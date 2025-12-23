/**
 * @file App.jsx
 * @description Orquestador principal de la aplicación "AsistQR".
 * Integra todos los hooks de lógica y coordina la navegación rindiendo una interfaz fluida.
 */

import React, { useState, useEffect, useRef } from 'react';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { QrCode, Settings, XCircle } from 'lucide-react';

// --- CONFIGURACIÓN Y UTILIDADES ---
import { db, isDemoMode } from './config/firebase';
import { playBeep } from './utils/helpers';

// --- COMPONENTES UI (Interfaz) ---
import ScannerView from './components/ScannerView';
import StudentsView from './components/StudentsView';
import LogsView from './components/LogsView';
import Notification from './components/Notification';
import ConfirmationModal from './components/ConfirmationModal';
import QRPreview from './components/QRPreview';

// --- HOOKS PERSONALIZADOS (Lógica de Negocio) ---
import { useAuth } from './hooks/useAuth';
import { useStudents } from './hooks/useStudents';
import { useLogs } from './hooks/useLogs';

export default function App() {
  // --- ESTADOS DE NAVEGACIÓN Y MENSAJES ---
  const [view, setView] = useState('scanner');           // Define qué vista mostrar ('scanner' o 'admin').
  const [errorMessage, setErrorMessage] = useState(null); // Atrapa fallos críticos del sistema.
  const [notification, setNotification] = useState(null); // Controla los mensajes emergentes (Toasts).
  const [scanStatus, setScanStatus] = useState(null);     // Almacena el resultado del último escaneo para mostrar feedback.
  const [hoveredQR, setHoveredQR] = useState(null);       // ID del QR al que se le hace hover en la tabla.

  // --- ESTADOS DE GESTIÓN (Formulario y Modales) ---
  const [isEditing, setIsEditing] = useState(false);      // Alterna modo Crear/Editar alumno.
  const [currentStudent, setCurrentStudent] = useState({ name: '', grade: '', id: '' });
  const [confirmation, setConfirmation] = useState({ isOpen: false, title: '', message: '', onConfirm: null });

  // --- INTEGRACIÓN DE HOOKS ---
  // Maneja el inicio de sesión automático.
  const user = useAuth(setErrorMessage);

  // Función auxiliar para disparar notificaciones visuales fáciles.
  const showNotification = (message, type = 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000); // Autocierre tras 5s.
  };

  // Gestionan la lista de estudiantes y el historial de registros.
  const { students, setStudents, saveStudent, deleteStudent } = useStudents(user, setErrorMessage, showNotification);
  const { logs, setLogs, downloadReport } = useLogs(user, setErrorMessage);

  /**
   * EFECTO: Limpieza automática del estado de escaneo.
   * Una vez que aparece el mensaje de "¡Bienvenido!", este desaparece tras 5 segundos.
   */
  useEffect(() => {
    if (scanStatus) {
      const timer = setTimeout(() => setScanStatus(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [scanStatus]);

  // Ref para evitar que un mismo código se procese dos veces seguidas accidentalmente (debounce síncrono).
  const lastScanRef = useRef({ code: null, timestamp: 0 });

  /**
   * FUNCIÓN CORE: Procesa el código QR leído por la cámara.
   * @param {string} code El contenido extraído del código QR.
   */
  const processCode = async (code) => {
    if (!code) return;
    const now = Date.now();

    // Evita escaneos duplicados en un intervalo de 3 segundos (protección extra al cooldown de la cámara).
    if (lastScanRef.current.code === code && (now - lastScanRef.current.timestamp < 3000)) return;
    lastScanRef.current = { code, timestamp: now };

    // Busca al estudiante en la lista cargada de la base de datos.
    const student = students.find(s => s.id === code);

    if (student) {
      // Lógica de alternancia: Si estaba 'dentro', lo marca 'fuera' y viceversa.
      const newStatus = student.currentStatus === 'dentro' ? 'fuera' : 'dentro';
      playBeep('success');

      // --- LÓGICA MODO DEMO (Sin Servidor) ---
      if (isDemoMode) {
        const newLog = {
          id: `log-${Date.now()}`,
          studentId: student.id,
          studentName: student.name,
          grade: student.grade,
          action: newStatus,
          timestamp: Date.now()
        };
        setLogs(prev => [newLog, ...prev]);
        setStudents(prev => prev.map(s => s.id === student.id ? { ...s, currentStatus: newStatus } : s));
        setScanStatus({
          type: 'success',
          message: newStatus === 'dentro' ? '¡Bienvenido/a!' : '¡Hasta luego!',
          student,
          action: newStatus
        });
        return;
      }

      // --- LÓGICA MODO PRODUCCIÓN (Conexión Real) ---
      try {
        // Registro del movimiento en la colección de LOGS.
        await addDoc(collection(db, 'logs'), {
          studentId: student.id,
          studentName: student.name,
          grade: student.grade,
          action: newStatus,
          timestamp: serverTimestamp()
        });
        // Actualización del estado actual en el documento del ESTUDIANTE.
        await updateDoc(doc(db, 'students', student.id), {
          currentStatus: newStatus,
          lastUpdate: serverTimestamp()
        });
        // Notificación visual de éxito.
        setScanStatus({
          type: 'success',
          message: newStatus === 'dentro' ? '¡Bienvenido/a!' : '¡Hasta luego!',
          student,
          action: newStatus
        });
        setErrorMessage(null);
      } catch (err) {
        setErrorMessage(`Error de servidor al registrar: ${err.message}`);
        setScanStatus({ type: 'error', message: 'Fallo al guardar en la nube.' });
      }
    } else {
      // El ID leído no corresponde a ningún alumno registrado.
      playBeep('error');
      setScanStatus({ type: 'error', message: 'Código QR no reconocido en el sistema.' });
    }
  };

  /**
   * Muestra el modal de confirmación antes de borrar un alumno.
   */
  const handleDeleteStudent = (id) => {
    setConfirmation({
      isOpen: true,
      title: '¿Confirmar eliminación?',
      message: 'Al eliminar a este alumno se perderá su registro. El código QR asociado dejará de funcionar.',
      onConfirm: async () => {
        await deleteStudent(id);
        setConfirmation(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  /**
   * Carga los datos de un alumno en el formulario superior para editarlos.
   */
  const startEdit = (student) => {
    setCurrentStudent(student);
    setIsEditing(true);
    // Desplazamiento automático al formulario opcional (mejorar UX).
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- PROTECTOR DE CARGA INICIAL ---
  if (!user) return <div className="flex items-center justify-center h-screen text-gray-400 font-medium animate-pulse">Conectando con AsistQR...</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-gray-800 font-sans">

      {/* BARRA DE NAVEGACIÓN SUPERIOR */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex flex-col md:flex-row justify-between items-center sticky top-0 z-50 gap-4 shadow-sm">
        <div className="flex items-center gap-3 w-full md:w-auto justify-center md:justify-start">
          <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-full object-cover shadow-md border-2 border-slate-100" />
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
            Asist<span className="text-[#702427]">QR</span>
          </h1>
        </div>

        {/* SELECTOR DE VISTA (Tabs) */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-full md:w-auto overflow-x-auto justify-center">
          <button
            onClick={() => setView('scanner')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${view === 'scanner' ? 'bg-[#702427] text-white shadow-md' : 'text-gray-500 hover:bg-gray-200'}`}
          >
            <QrCode className="w-4 h-4" /> Escáner
          </button>
          <button
            onClick={() => setView('admin')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${view === 'admin' ? 'bg-[#702427] text-white shadow-md' : 'text-gray-500 hover:bg-gray-200'}`}
          >
            <Settings className="w-4 h-4" /> Administración
          </button>
        </div>
      </nav>

      {/* AVISOS DE SISTEMA (Demo y Errores) */}
      {isDemoMode && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-700 px-6 py-2 text-xs text-center font-bold">
          🛡️ MODO DESCONNECTED: Los datos no se persistirán en el servidor.
        </div>
      )}
      {errorMessage && (
        <div className="bg-red-600 text-white px-6 py-4 text-sm text-center font-bold flex justify-center items-center gap-3 animate-slide-up">
          <XCircle className="w-5 h-5 flex-shrink-0" />
          {errorMessage}
        </div>
      )}

      {/* CONTRUIDO DE LA VISTA SELECCIONADA */}
      <main className="max-w-6xl mx-auto p-6">
        {view === 'scanner' ? (
          <ScannerView onScan={processCode} scanStatus={scanStatus} />
        ) : (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-3">
                <h2 className="text-2xl font-bold text-gray-800">Panel de Gestión Administrativa</h2>
              </div>

              {/* COLUMNA DIRECTORIO */}
              <div className="lg:col-span-3 xl:col-span-1">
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
              </div>

              {/* COLUMNA REPORTES */}
              <div className="lg:col-span-3 xl:col-span-2">
                <LogsView logs={logs} downloadReport={downloadReport} />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ELEMENTOS GLOBALES FLOTANTES */}
      <Notification notification={notification} />
      <ConfirmationModal
        isOpen={confirmation.isOpen}
        title={confirmation.title}
        message={confirmation.message}
        onConfirm={confirmation.onConfirm}
        onCancel={() => setConfirmation({ ...confirmation, isOpen: false })}
      />
      <QRPreview hoveredQR={hoveredQR} />

      {/* ANIMACIONES GLOBALES PERSONALIZADAS */}
      <style dangerouslySetInnerHTML={{
        __html: `
                @keyframes fadeIn { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
                .animate-fadeIn { animation: fadeIn 0.5s ease-out; }
                @keyframes bounceIn { 0% { transform: scale(0.95); opacity: 0; } 70% { transform: scale(1.02); } 100% { transform: scale(1); opacity: 1; } }
                .animate-bounce-in { animation: bounceIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
                @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .animate-slide-up { animation: slideUp 0.3s ease-out; }
            `}} />
    </div>
  );
}