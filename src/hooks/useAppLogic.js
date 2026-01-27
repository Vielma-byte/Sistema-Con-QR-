/**
 * @file useAppLogic.js
 * @description Hook "Fachada" que centraliza toda la lógica de estado y negocio de la aplicación.
 * Orquesta los hooks de entidades (students, teachers, etc.) y gestiona el flujo principal.
 */
import { useState, useEffect, useRef } from 'react';
import { collection, addDoc, updateDoc, doc, serverTimestamp, runTransaction } from 'firebase/firestore';
import { db, isDemoMode } from '../config/firebase';
import { playBeep } from '../utils/helpers';
import { useAuth } from './useAuth';
import { useStudents } from './useStudents';
import { useTeachers } from './useTeachers';
import { useSchedules } from './useSchedules';
import { useLogs } from './useLogs';

export const useAppLogic = () => {
    // --- ESTADOS DE NAVEGACIÓN Y MENSAJES ---
    const [view, setView] = useState('scanner');
    const [adminTab, setAdminTab] = useState('students');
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
    const { logs, setLogs, downloadReport, updateLogComputerNumber, deleteLog, deleteLogsByPeriod, countLogsByPeriod } = useLogs(user, setErrorMessage);

    const [activeClass, setActiveClass] = useState(null);

    // --- EFECTO: ACTUALIZACIÓN DE CLASE ACTIVA ---
    useEffect(() => {
        const updateActive = () => {
            const active = getCurrentActiveClass();
            setActiveClass(active);
        };
        updateActive();
        const interval = setInterval(updateActive, 30000);
        return () => clearInterval(interval);
    }, [schedules, getCurrentActiveClass]);

    // --- HELPERS INTERNOS PARA CHECKOUT ---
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
            console.log("Simulando update docente demo:", status);
        } else {
            await updateDoc(doc(db, 'teachers', id), {
                currentStatus: status,
                classEndTime,
                lastUpdate: serverTimestamp()
            });
        }
    };

    // --- LOGICA DE CHECKOUT AUTOMÁTICO ---
    const executeAutoCheckout = async (student) => {
        if (isDemoMode) {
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

                if (latestData.currentStatus === 'fuera') {
                    console.log(`Checkout omitido para ${student.name}: Ya marcado como fuera.`);
                    return;
                }

                transaction.update(studentRef, {
                    currentStatus: 'fuera',
                    classEndTime: null,
                    lastUpdate: serverTimestamp()
                });

                const newLogRef = doc(collection(db, 'logs'));
                transaction.set(newLogRef, {
                    studentId: student.id,
                    studentName: student.name,
                    grade: student.grade,
                    action: 'salida (auto)',
                    subject: student.currentStatus,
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

                transaction.update(teacherRef, {
                    currentStatus: 'Disponible',
                    classEndTime: null,
                    lastUpdate: serverTimestamp()
                });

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

    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            students.forEach(async (s) => {
                if (s.currentStatus !== 'fuera' && s.classEndTime) {
                    if (now > s.classEndTime) {
                        await executeAutoCheckout(s);
                    }
                }
            });
            teachers.forEach(async (t) => {
                if (t.currentStatus && t.currentStatus !== 'Disponible' && t.classEndTime) {
                    if (now > t.classEndTime) {
                        await executeTeacherCheckout(t);
                    }
                }
            });
        }, 60000);
        return () => clearInterval(interval);
    }, [students, teachers]);

    // --- PROCESAMIENTO QR ---
    const lastScanRef = useRef({ code: null, timestamp: 0 });

    const processCode = async (code) => {
        if (!code) return;
        const now = Date.now();

        if (lastScanRef.current.code === code && (now - lastScanRef.current.timestamp < 3000)) return;
        lastScanRef.current = { code, timestamp: now };

        const activeClass = getCurrentActiveClass();
        const student = students.find(s => s.id === code);
        const teacher = teachers.find(t => t.id === code);

        if (teacher) {
            if (!activeClass) {
                playBeep('error');
                setScanStatus({ type: 'error', message: `Hola ${teacher.name}, no tienes clase programada en este horario.` });
                return;
            }

            if (activeClass.teacherName === teacher.name && activeClass.specialty === teacher.specialty) {
                if (teacher.currentStatus === activeClass.subject) {
                    playBeep('success');
                    await registerLog(teacher.id, teacher.name, "MAESTRO", 'salida', activeClass.subject, teacher.name);
                    await updateTeacherStatus(teacher.id, 'Disponible', null);
                    setScanStatus({ type: 'success', message: `Salida Registrada: ${activeClass.subject}`, student: { name: teacher.name, grade: 'DOCENTE' }, action: 'salida' });
                    return;
                }

                playBeep('success');
                const logMessage = `Impartiendo: ${activeClass.subject} (${activeClass.group})`;
                const today = new Date();
                const [startH] = activeClass.startTime.split(':').map(Number);
                const [endH, endM] = activeClass.endTime.split(':').map(Number);
                let endTimeDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), endH, endM, 0);

                if (endTimeDate < today && endH < startH) {
                    endTimeDate.setDate(endTimeDate.getDate() + 1);
                }

                await registerLog(teacher.id, teacher.name, "MAESTRO", logMessage, activeClass.subject, teacher.name);
                await updateTeacherStatus(teacher.id, activeClass.subject, endTimeDate.getTime());

                setScanStatus({ type: 'success', message: `¡Bienvenido Maestro ${teacher.name}!`, student: { name: teacher.name, grade: 'DOCENTE' }, action: logMessage });
            } else {
                playBeep('error');
                setScanStatus({ type: 'error', message: `Error de Asignación: La clase actual es ${activeClass.subject} con ${activeClass.teacherName}.` });
            }
            return;
        }

        if (student) {
            if (!activeClass) {
                playBeep('error');
                setScanStatus({ type: 'error', message: 'No hay clases de laboratorio registradas en este momento.' });
                return;
            }

            if (student.grade === activeClass.group) {
                if (student.currentStatus === activeClass.subject) {
                    playBeep('success');
                    await registerLog(student.id, student.name, student.grade, 'salida', activeClass.subject, activeClass.teacherName);
                    await updateStudentStatus(student.id, 'fuera', null);
                    setScanStatus({ type: 'success', message: `Salida Registrada: ${activeClass.subject}`, student, action: 'salida' });
                    return;
                }

                const today = new Date();
                const [startH] = activeClass.startTime.split(':').map(Number);
                const [endH, endM] = activeClass.endTime.split(':').map(Number);
                let endTimeDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), endH, endM, 0);

                if (endTimeDate < today && endH < startH) {
                    endTimeDate.setDate(endTimeDate.getDate() + 1);
                }

                const newStatus = activeClass.subject;
                playBeep('success');
                await registerLog(student.id, student.name, student.grade, 'dentro', activeClass.subject, activeClass.teacherName);
                await updateStudentStatus(student.id, newStatus, endTimeDate.getTime());
                setScanStatus({ type: 'success', message: `Asistencia Cursada: ${activeClass.subject}`, student, action: newStatus });
            } else {
                playBeep('error');
                setScanStatus({ type: 'error', message: `Acceso Denegado: Tu grupo (${student.grade}) no corresponde a la clase actual (${activeClass.group} - ${activeClass.subject}).` });
            }
            return;
        }

        playBeep('error');
        setScanStatus({ type: 'error', message: `Código QR no reconocido en el sistema: ${code}` });
    };

    // --- HANDLERS UI ---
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
        await updateScheduleSlot(id, updatedData);
        const daysMap = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        const today = new Date();
        const currentDayName = daysMap[today.getDay()];

        if (updatedData.day === currentDayName) {
            const [startH] = updatedData.startTime.split(':').map(Number);
            const [endH, endM] = updatedData.endTime.split(':').map(Number);
            let newEndTimeDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), endH, endM, 0);
            if (newEndTimeDate < today && endH < startH) {
                newEndTimeDate.setDate(newEndTimeDate.getDate() + 1);
            }
            const relevantStudents = students.filter(s => s.currentStatus === updatedData.subject && s.grade === updatedData.group);
            if (relevantStudents.length > 0) {
                relevantStudents.forEach(async (s) => await updateStudentStatus(s.id, s.currentStatus, newEndTimeDate.getTime()));
                showNotification(`Se actualizó la hora de salida para ${relevantStudents.length} alumnos.`, 'info');
            }
            const relevantTeachers = teachers.filter(t => t.currentStatus === updatedData.subject);
            if (relevantTeachers.length > 0) {
                relevantTeachers.forEach(async (t) => {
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

    return {
        user,
        view, setView,
        adminTab, setAdminTab,
        errorMessage, setErrorMessage,
        notification, showNotification,
        scanStatus, setScanStatus,
        hoveredQR, setHoveredQR,
        isEditing, setIsEditing,
        currentStudent, setCurrentStudent,
        confirmation, setConfirmation,
        students, saveStudent,
        teachers, saveTeacher, deleteTeacher,
        schedules, addScheduleSlot, deleteScheduleSlot,
        logs, downloadReport, updateLogComputerNumber, deleteLog, deleteLogsByPeriod, countLogsByPeriod,
        activeClass,
        processCode,
        handleDeleteStudent,
        handleUpdateSchedule,
        startEdit
    };
};
