/**
 * @file App.jsx
 * @description Orquestador principal de la aplicación "AsistQR".
 * Integra lógica de Alumnos, Maestros y Horarios con validación estricta de asistencia.
 */

import React, { useState, useEffect, useRef } from 'react';
import { collection, addDoc, updateDoc, doc, serverTimestamp, runTransaction } from 'firebase/firestore';
import { QrCode, Settings, XCircle, Users, Calendar, ClipboardList, UserCog } from 'lucide-react';

// --- CONFIGURACIÓN Y UTILIDADES ---
import { db, isDemoMode } from './config/firebase';
import { playBeep } from './utils/helpers';

// --- COMPONENTES UI (Interfaz) ---
import ScannerView from './components/ScannerView';
import StudentsView from './components/StudentsView';
import TeachersView from './components/TeachersView';
import SchedulesView from './components/SchedulesView';
import LogsView from './components/LogsView';
import Notification from './components/Notification';
import ConfirmationModal from './components/ConfirmationModal';
import QRPreview from './components/QRPreview';

// --- HOOKS PERSONALIZADOS (Lógica de Negocio) ---
import { useAuth } from './hooks/useAuth';
import { useStudents } from './hooks/useStudents';
import { useTeachers } from './hooks/useTeachers';
import { useSchedules } from './hooks/useSchedules';
import { useLogs } from './hooks/useLogs';

export default function App() {
  // --- ESTADOS DE NAVEGACIÓN Y MENSAJES ---
  const [view, setView] = useState('scanner');
  const [adminTab, setAdminTab] = useState('students');   // Sub-navegación: students, teachers, schedules, logs
  const [errorMessage, setErrorMessage] = useState(null);
  const [notification, setNotification] = useState(null);
  const [scanStatus, setScanStatus] = useState(null);
  const [hoveredQR, setHoveredQR] = useState(null);

  // --- ESTADOS DE GESTIÓN (Formulario y Modales) ---
  const [isEditing, setIsEditing] = useState(false);
  const [currentStudent, setCurrentStudent] = useState({ name: '', grade: '', id: '' });
  const [confirmation, setConfirmation] = useState({ isOpen: false, title: '', message: '', onConfirm: null });

  // --- INTEGRACIÓN DE HOOKS ---
  const user = useAuth(setErrorMessage);

  const showNotification = (message, type = 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const { students, setStudents, saveStudent, deleteStudent } = useStudents(user, setErrorMessage, showNotification);
  const { teachers, saveTeacher, deleteTeacher } = useTeachers(user, setErrorMessage, showNotification);
  const { schedules, addScheduleSlot, deleteScheduleSlot, updateScheduleSlot, getCurrentActiveClass } = useSchedules(user, setErrorMessage, showNotification);
  const { logs, setLogs, downloadReport } = useLogs(user, setErrorMessage);

  const [activeClass, setActiveClass] = useState(null);

  // --- EFECTO: ACTUALIZACIÓN DE CLASE ACTIVA ---
  useEffect(() => {
    const updateActive = () => {
      const active = getCurrentActiveClass();
      setActiveClass(active);
    };
    updateActive(); // Ejecutar al montar y al cambiar horarios
    const interval = setInterval(updateActive, 30000); // Revisar cada 30 segundos
    return () => clearInterval(interval);
  }, [schedules, getCurrentActiveClass]);

  // --- FUNCIÓN TRANSACCIONAL: CHEQUEO AUTOMÁTICO ---
  // Previene duplicados si hay múltiples pestañas abiertas.
  const executeAutoCheckout = async (student) => {
    if (isDemoMode) {
      // En modo demo no usamos transacción compleja
      await updateStudentStatus(student.id, 'fuera', null);
      await registerLog(student.id, student.name, student.grade, 'salida (auto)', student.currentStatus, 'SISTEMA');
      return;
    }

    try {
      await runTransaction(db, async (transaction) => {
        const studentRef = doc(db, 'students', student.id);
        const sfDoc = await transaction.get(studentRef);

        if (!sfDoc.exists()) throw "Student does not exist!";

        const latestData = sfDoc.data();

        // Verificación Crucial: Solo proceder si el alumno sigue "dentro".
        // Esto evita que la segunda pestaña ejecute el log nuevamente.
        if (latestData.currentStatus === 'fuera') {
          console.log(`Checkout omitido para ${student.name}: Ya marcado como fuera.`);
          return;
        }

        // 1. Actualizar estado del alumno
        transaction.update(studentRef, {
          currentStatus: 'fuera',
          classEndTime: null,
          lastUpdate: serverTimestamp()
        });

        // 2. Crear Log de salida
        // Usamos doc() sobre la colección para generar ID automático dentro de la transacción
        const newLogRef = doc(collection(db, 'logs'));
        transaction.set(newLogRef, {
          studentId: student.id,
          studentName: student.name,
          grade: student.grade,
          action: 'salida (auto)',
          subject: student.currentStatus, // Usamos el status anterior que es la materia
          teacherName: 'SISTEMA',
          timestamp: serverTimestamp()
        });
      });
      console.log(`Auto-checkout exitoso para: ${student.name}`);
    } catch (e) {
      console.error("Error en transacción de auto-checkout:", e);
    }
  };

  const executeTeacherCheckout = async (teacher) => {
    if (isDemoMode) {
      await updateTeacherStatus(teacher.id, 'Disponible', null);
      await registerLog(teacher.id, teacher.name, "MAESTRO", 'salida (auto)', teacher.currentStatus, teacher.name);
      return;
    }

    try {
      await runTransaction(db, async (transaction) => {
        const teacherRef = doc(db, 'teachers', teacher.id);
        const tDoc = await transaction.get(teacherRef);

        if (!tDoc.exists()) throw "Teacher does not exist!";

        const latestData = tDoc.data();

        if (latestData.currentStatus === 'Disponible' || !latestData.currentStatus) {
          console.log(`Checkout omitido para ${teacher.name}: Ya marcado como fuera.`);
          return;
        }

        // 1. Actualizar estado del maestro
        transaction.update(teacherRef, {
          currentStatus: 'Disponible',
          classEndTime: null,
          lastUpdate: serverTimestamp()
        });

        // 2. Crear Log de salida
        const newLogRef = doc(collection(db, 'logs'));
        transaction.set(newLogRef, {
          studentId: teacher.id,
          studentName: teacher.name,
          grade: "MAESTRO",
          action: 'salida (auto)',
          subject: teacher.currentStatus,
          teacherName: teacher.name,
          timestamp: serverTimestamp()
        });
      });
      console.log(`Auto-checkout exitoso para maestro: ${teacher.name}`);
    } catch (e) {
      console.error("Error en transacción de auto-checkout maestro:", e);
    }
  };

  // --- EFECTO: AUTO-CHECKOUT (Salida Automática) ---
  useEffect(() => {
    // Revisa cada minuto si alguna clase activa ha terminado
    const interval = setInterval(() => {
      // En Demo y Producción, iteramos sobre los estudiantes "dentro"
      const now = Date.now();

      students.forEach(async (s) => {
        if (s.currentStatus !== 'fuera' && s.classEndTime) {
          // Si la hora actual es mayor a la hora de fin de clase + 1 minuto de tolerancia
          if (now > s.classEndTime) {
            // Usar la función transaccional en lugar de llamadas directas
            await executeAutoCheckout(s);
          }
        }
      });

      // Iterar sobre maestros para auto-checkout
      teachers.forEach(async (t) => {
        if (t.currentStatus && t.currentStatus !== 'Disponible' && t.classEndTime) {
          if (now > t.classEndTime) {
            await executeTeacherCheckout(t);
          }
        }
      });

    }, 60000); // 60 segundos

    return () => clearInterval(interval);
  }, [students, teachers]);

  const lastScanRef = useRef({ code: null, timestamp: 0 });

  /**
   * FUNCIÓN CORE: Procesa el código QR leído por la cámara.
   * Aplica validación estricta contra el horario actual.
   */
  const processCode = async (code) => {
    if (!code) return;
    const now = Date.now();

    if (lastScanRef.current.code === code && (now - lastScanRef.current.timestamp < 3000)) return;
    lastScanRef.current = { code, timestamp: now };

    // 1. Obtener contexto del horario actual
    const activeClass = getCurrentActiveClass();

    // 2. Identificar si es Alumno o Maestro
    const student = students.find(s => s.id === code);
    const teacher = teachers.find(t => t.id === code);

    // --- FLUJO MAESTRO ---
    if (teacher) {
      if (!activeClass) {
        playBeep('error');
        setScanStatus({ type: 'error', message: `Hola ${teacher.name}, no tienes clase programada en este horario.` });
        return;
      }

      // Validación estricta: Maestro y Especialidad deben coincidir con el horario
      if (activeClass.teacherName === teacher.name && activeClass.specialty === teacher.specialty) {

        // --- LÓGICA DE TOGGLE MAESTRO (Salida Manual) ---
        if (teacher.currentStatus === activeClass.subject) {
          playBeep('success');
          await registerLog(teacher.id, teacher.name, "MAESTRO", 'salida', activeClass.subject, teacher.name);
          await updateTeacherStatus(teacher.id, 'Disponible', null);

          setScanStatus({
            type: 'success',
            message: `Salida Registrada: ${activeClass.subject}`,
            student: { name: teacher.name, grade: 'DOCENTE' },
            action: 'salida'
          });
          return;
        }

        // --- ENTRADA MAESTRO ---
        playBeep('success');
        const logMessage = `Impartiendo: ${activeClass.subject} (${activeClass.group})`;

        // Calcular Fin de Clase
        const today = new Date();
        const [startH] = activeClass.startTime.split(':').map(Number);
        const [endH, endM] = activeClass.endTime.split(':').map(Number);
        let endTimeDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), endH, endM, 0);

        if (endTimeDate < today && endH < startH) {
          endTimeDate.setDate(endTimeDate.getDate() + 1);
        }

        await registerLog(teacher.id, teacher.name, "MAESTRO", logMessage, activeClass.subject, teacher.name);
        await updateTeacherStatus(teacher.id, activeClass.subject, endTimeDate.getTime());

        setScanStatus({
          type: 'success',
          message: `¡Bienvenido Maestro ${teacher.name}!`,
          student: { name: teacher.name, grade: 'DOCENTE' }, // Adaptación de estructura para reutilizar visualización
          action: logMessage
        });
      } else {
        playBeep('error');
        setScanStatus({
          type: 'error',
          message: `Error de Asignación: La clase actual es ${activeClass.subject} con ${activeClass.teacherName}.`
        });
      }
      return;
    }

    // --- FLUJO ALUMNO ---
    if (student) {
      if (!activeClass) {
        playBeep('error');
        setScanStatus({ type: 'error', message: 'No hay clases de laboratorio registradas en este momento.' });
        return;
      }

      // Validación estricta: Grupo del alumno debe coincidir con el horario
      if (student.grade === activeClass.group) {
        // LÓGICA DE TOGGLE: Si ya está en esta clase, marcar salida. Si no, marcar entrada.
        if (student.currentStatus === activeClass.subject) {
          // --- MARCAR SALIDA ---
          playBeep('success');
          await registerLog(student.id, student.name, student.grade, 'salida', activeClass.subject, activeClass.teacherName);
          // Al salir, limpiamos classEndTime también
          await updateStudentStatus(student.id, 'fuera', null);

          setScanStatus({
            type: 'success',
            message: `Salida Registrada: ${activeClass.subject}`,
            student,
            action: 'salida'
          });
          return;
        }

        // --- MARCAR ENTRADA (Si no está en esta clase) ---
        // Calcular Timestamp de Fin de Clase para Auto-Checkout
        const today = new Date();
        const [startH] = activeClass.startTime.split(':').map(Number);
        const [endH, endM] = activeClass.endTime.split(':').map(Number);
        let endTimeDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), endH, endM, 0);

        // Manejo de cruce de medianoche: Si la clase termina al día siguiente (h_fin < h_inicio)
        // O si simplemente endTimeDate quedó en el pasado (ej. hoy es 23:30, fin 00:00 -> fin es hoy 00:00 AM que ya pasó)
        if (endTimeDate < today && endH < startH) {
          endTimeDate.setDate(endTimeDate.getDate() + 1);
        }

        const newStatus = activeClass.subject;

        playBeep('success');

        await registerLog(student.id, student.name, student.grade, 'dentro', activeClass.subject, activeClass.teacherName);
        await updateStudentStatus(student.id, newStatus, endTimeDate.getTime());

        setScanStatus({
          type: 'success',
          message: `Asistencia Cursada: ${activeClass.subject}`,
          student,
          action: newStatus
        });
      } else {
        playBeep('error');
        setScanStatus({
          type: 'error',
          message: `Acceso Denegado: Tu grupo (${student.grade}) no corresponde a la clase actual (${activeClass.group} - ${activeClass.subject}).`
        });
      }
      return;
    }

    // Código no reconocido
    playBeep('error');
    setScanStatus({ type: 'error', message: `Código QR no reconocido en el sistema: ${code}` });
  };

  // Helpers para registro
  const registerLog = async (id, name, grade, action, subject, teacherName) => {
    if (isDemoMode) {
      const newLog = {
        id: `log-${Date.now()}`,
        studentId: id,
        studentName: name,
        grade,
        action,
        subject,
        teacherName,
        timestamp: Date.now()
      };
      setLogs(prev => [newLog, ...prev]);
    } else {
      await addDoc(collection(db, 'logs'), {
        studentId: id,
        studentName: name,
        grade,
        action,
        subject,
        teacherName,
        timestamp: serverTimestamp()
      });
    }
  };

  const updateStudentStatus = async (id, status, classEndTime) => {
    if (isDemoMode) {
      setStudents(prev => prev.map(s => s.id === id ? { ...s, currentStatus: status, classEndTime } : s));
    } else {
      await updateDoc(doc(db, 'students', id), {
        currentStatus: status,
        classEndTime,
        lastUpdate: serverTimestamp()
      });
    }
  };

  const updateTeacherStatus = async (id, status, classEndTime) => {
    if (isDemoMode) {
      // En demo no tenemos setTeachers expuesto aqui directamente desde useTeachers si no lo retornamos
      // Pero TeachersView usa 'teachers' que viene de useTeachers.
      // Para que funcione en Demo tendria que exponer setTeachers en useTeachers.
      // Por ahora asumimos modo producción o ignoramos demo update visual instantaneo si no es critico.
      console.log("Simulando update docente demo:", status);
    } else {
      await updateDoc(doc(db, 'teachers', id), {
        currentStatus: status,
        classEndTime,
        lastUpdate: serverTimestamp()
      });
    }
  };

  const handleDeleteStudent = (id) => {
    setConfirmation({
      isOpen: true,
      title: '¿Confirmar eliminación?',
      message: 'Al eliminar se perderá el registro historial.',
      onConfirm: async () => {
        await deleteStudent(id);
        setConfirmation(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleUpdateSchedule = async (id, updatedData) => {
    // 1. Actualizar el horario en BD
    await updateScheduleSlot(id, updatedData);

    // 2. Lógica para actualizar el tiempo de salida de los alumnos que YA están en esa clase.
    // Solo si el día modificado es HOY.
    const daysMap = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const today = new Date();
    const currentDayName = daysMap[today.getDay()];

    if (updatedData.day === currentDayName) {
      const [startH] = updatedData.startTime.split(':').map(Number);
      const [endH, endM] = updatedData.endTime.split(':').map(Number);

      let newEndTimeDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), endH, endM, 0);

      // Manejo de cruce de medianoche
      if (newEndTimeDate < today && endH < startH) {
        newEndTimeDate.setDate(newEndTimeDate.getDate() + 1);
      }

      // Buscar alumnos afectados (Status = Materia y Grado = Grupo)
      const relevantStudents = students.filter(s =>
        s.currentStatus === updatedData.subject && s.grade === updatedData.group
      );

      if (relevantStudents.length > 0) {
        console.log(`Actualizando salida para ${relevantStudents.length} alumnos activos.`);
        relevantStudents.forEach(async (s) => {
          await updateStudentStatus(s.id, s.currentStatus, newEndTimeDate.getTime());
        });
        showNotification(`Se actualizó la hora de salida para ${relevantStudents.length} alumnos.`, 'info');
      }

      // Buscar maestros afectados (Status = Materia)
      // Asumimos que un maestro solo puede impartir una materia a la vez con ese nombre.
      const relevantTeachers = teachers.filter(t => t.currentStatus === updatedData.subject);

      if (relevantTeachers.length > 0) {
        console.log(`Actualizando salida para ${relevantTeachers.length} maestros activos.`);
        relevantTeachers.forEach(async (t) => {
          // Validamos que sea el mismo maestro asignado al horario (por seguridad)
          if (t.name === updatedData.teacherName) {
            await updateTeacherStatus(t.id, t.currentStatus, newEndTimeDate.getTime());
          }
        });
        showNotification(`Hora de salida actualizada para el maestro en curso.`, 'info');
      }
    }
  };

  const startEdit = (student) => {
    setCurrentStudent(student);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!user) return <div className="flex items-center justify-center h-screen text-gray-400 font-medium animate-pulse">Conectando con AsistQR...</div>;



  return (
    <div className="min-h-screen bg-slate-50 text-gray-800 font-sans">
      {/* BARRA SUPERIOR */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex flex-col md:flex-row justify-between items-center sticky top-0 z-50 gap-4 shadow-sm">
        <div className="flex items-center gap-3 w-full md:w-auto justify-center md:justify-start">
          <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-full object-cover shadow-md border-2 border-slate-100" />
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
            Asist<span className="text-[#702427]">QR</span>
          </h1>
        </div>

        {/* TABS PRINCIPALES */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          <button onClick={() => setView('scanner')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${view === 'scanner' ? 'bg-[#702427] text-white shadow-md' : 'text-gray-500 hover:bg-gray-200'}`}>
            <QrCode className="w-4 h-4" /> Escáner
          </button>
          <button onClick={() => setView('admin')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${view === 'admin' ? 'bg-[#702427] text-white shadow-md' : 'text-gray-500 hover:bg-gray-200'}`}>
            <Settings className="w-4 h-4" /> Administración
          </button>
        </div>
      </nav>

      {/* FEEDBACK */}
      {isDemoMode && <div className="bg-amber-50 border-b border-amber-200 text-amber-700 px-6 py-2 text-xs text-center font-bold">🛡️ MODO DEMO</div>}
      {errorMessage && <div className="bg-red-600 text-white px-6 py-4 text-sm text-center font-bold flex justify-center items-center gap-3 animate-slide-up"><XCircle className="w-5 h-5 flex-shrink-0" />{errorMessage}</div>}

      <main className="max-w-6xl mx-auto p-6">
        {view === 'scanner' ? (
          <ScannerView
            onScan={processCode}
            scanStatus={scanStatus}
            onScanReset={() => setScanStatus(null)}
          />
        ) : (
          <div className="space-y-6 animate-fadeIn">
            {/* SUB-NAVEGACIÓN ADMIN */}
            <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-4">
              <button onClick={() => setAdminTab('students')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${adminTab === 'students' ? 'bg-white text-[#702427] shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'}`}>
                <Users className="w-4 h-4" /> Alumnos
              </button>
              <button onClick={() => setAdminTab('teachers')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${adminTab === 'teachers' ? 'bg-white text-[#702427] shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'}`}>
                <UserCog className="w-4 h-4" /> Maestros
              </button>
              <button onClick={() => setAdminTab('schedules')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${adminTab === 'schedules' ? 'bg-white text-[#702427] shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'}`}>
                <Calendar className="w-4 h-4" /> Horarios
              </button>
              <button onClick={() => setAdminTab('logs')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${adminTab === 'logs' ? 'bg-white text-[#702427] shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'}`}>
                <ClipboardList className="w-4 h-4" /> Registros
              </button>
            </div>

            {/* CONTENIDO ADMIN */}
            <div className="min-h-[400px]">
              {adminTab === 'students' && (
                <StudentsView
                  students={students}
                  isEditing={isEditing}
                  currentStudent={currentStudent}
                  setCurrentStudent={setCurrentStudent}
                  handleSaveStudent={(e) => { e.preventDefault(); saveStudent(currentStudent, isEditing, setIsEditing, setCurrentStudent); }}
                  startEdit={startEdit}
                  handleDeleteStudent={handleDeleteStudent}
                  setIsEditing={setIsEditing}
                  setHoveredQR={setHoveredQR}
                  showNotification={showNotification}
                />
              )}
              {adminTab === 'teachers' && (
                <TeachersView
                  teachers={teachers}
                  saveTeacher={saveTeacher}
                  deleteTeacher={deleteTeacher}
                  setHoveredQR={setHoveredQR}
                  currentActiveClass={activeClass}
                />
              )}
              {adminTab === 'schedules' && (
                <SchedulesView
                  schedules={schedules}
                  addScheduleSlot={addScheduleSlot}
                  deleteScheduleSlot={deleteScheduleSlot}
                  updateScheduleSlot={handleUpdateSchedule}
                  teachers={teachers}
                />
              )}
              {adminTab === 'logs' && (
                <LogsView logs={logs} downloadReport={downloadReport} />
              )}
            </div>
          </div>
        )}
      </main>

      <Notification notification={notification} />
      <ConfirmationModal
        isOpen={confirmation.isOpen}
        title={confirmation.title}
        message={confirmation.message}
        onConfirm={confirmation.onConfirm}
        onCancel={() => setConfirmation({ ...confirmation, isOpen: false })}
      />
      <QRPreview hoveredQR={hoveredQR} />

      {/* ESTILOS GLOBALES */}
      <style dangerouslySetInnerHTML={{
        __html: `
                @keyframes fadeIn { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
                .animate-fadeIn { animation: fadeIn 0.5s ease-out; }
                @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .animate-slide-up { animation: slideUp 0.3s ease-out; }
            `}} />
    </div>
  );
}