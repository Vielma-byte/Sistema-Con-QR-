/**
 * @file useSchedules.js
 * @description Hook para la gestión de horarios de laboratorio.
 * Incluye lógica para determinar la clase activa actual basada en la hora y día.
 */

import { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, isDemoMode } from '../config/firebase';

/**
 * Hook useSchedules
 * @param {Object} user - Usuario autenticado.
 * @param {Function} setErrorMessage - Reporte de errores.
 * @param {Function} showNotification - Notificaciones UI.
 */
export const useSchedules = (user, setErrorMessage, showNotification) => {
    const [schedules, setSchedules] = useState([]);

    useEffect(() => {
        if (!user) return;

        if (isDemoMode) {
            // Datos de prueba detallados para validación manual
            setSchedules([
                {
                    id: 'sched-1',
                    day: 'Lunes',
                    startTime: '07:00',
                    endTime: '09:00',
                    subject: 'Química I',
                    group: '3° A',
                    teacherName: 'Profesor X',
                    specialty: 'Química'
                },
                {
                    id: 'sched-2',
                    day: 'Miércoles',
                    startTime: '10:00',
                    endTime: '12:00',
                    subject: 'Física II',
                    group: '4° B',
                    teacherName: 'Maestra Y',
                    specialty: 'Física'
                }
            ]);
            return;
        }

        const schedRef = collection(db, 'schedules');
        const unsubSched = onSnapshot(schedRef, (snapshot) => {
            const schedData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setSchedules(schedData);
        }, (error) => {
            console.error("Firestore Error (Schedules):", error);
            setErrorMessage(`Error sincronizando horarios: ${error.message}`);
        });

        return () => unsubSched();
    }, [user, setErrorMessage]);

    const addScheduleSlot = async (slotData) => {
        // Validaciones básicas
        if (!slotData.day || !slotData.startTime || !slotData.endTime || !slotData.teacherName) {
            showNotification('Por favor complete todos los campos requeridos.', 'warning');
            return;
        }

        // SANITIZACIÓN
        const slotToSave = {
            ...slotData,
            subject: slotData.subject.toUpperCase(),
            group: slotData.group.toUpperCase()
        };

        if (isDemoMode) {
            setSchedules(prev => [...prev, { ...slotToSave, id: `demo-s-${Date.now()}` }]);
            showNotification('Horario añadido (Demo).', 'success');
            return;
        }

        try {
            await addDoc(collection(db, 'schedules'), {
                ...slotToSave,
                createdAt: serverTimestamp()
            });
            showNotification('Horario registrado correctamente.', 'success');
        } catch (err) {
            console.error(err);
            setErrorMessage(`Error al guardar horario: ${err.message}`);
            showNotification('Error al guardar.', 'error');
        }
    };

    const deleteScheduleSlot = async (id) => {
        if (isDemoMode) {
            setSchedules(prev => prev.filter(s => s.id !== id));
            showNotification('Horario eliminado (Demo).', 'success');
            return;
        }
        try {
            await deleteDoc(doc(db, 'schedules', id));
            showNotification('Horario eliminado.', 'success');
        } catch (err) {
            setErrorMessage(`Error eliminando horario: ${err.message}`);
            showNotification('Error al eliminar.', 'error');
        }
    };

    const updateScheduleSlot = async (id, updatedData) => {
        const dataToUpdate = {
            ...updatedData,
            subject: updatedData.subject ? updatedData.subject.toUpperCase() : undefined,
            group: updatedData.group ? updatedData.group.toUpperCase() : undefined
        };

        if (isDemoMode) {
            setSchedules(prev => prev.map(s => s.id === id ? { ...s, ...dataToUpdate } : s));
            showNotification('Horario actualizado (Demo).', 'success');
            return;
        }

        try {
            const docRef = doc(db, 'schedules', id);
            await updateDoc(docRef, { ...dataToUpdate, updatedAt: serverTimestamp() });
            showNotification('Horario actualizado correctamente.', 'success');
        } catch (err) {
            console.error(err);
            setErrorMessage(`Error al actualizar horario: ${err.message}`);
            showNotification('Error al actualizar.', 'error');
        }
    };

    /**
     * Determina si hay una clase activa ahorita mismo.
     * @returns {Object|null} Objeto horario o null si no hay clase.
     */
    const getCurrentActiveClass = () => {
        const daysMap = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        const now = new Date();
        const currentDayIndex = now.getDay();
        const currentDay = daysMap[currentDayIndex];

        // Formato HH:MM para comparación simple
        const currentMinutes = now.getHours() * 60 + now.getMinutes();

        // 1. Buscar clases del día de HOY
        const classToday = schedules.find(slot => {
            if (slot.day !== currentDay) return false;

            const [startH, startM] = slot.startTime.split(':').map(Number);
            const [endH, endM] = slot.endTime.split(':').map(Number);

            const startTotal = startH * 60 + startM;
            let endTotal = endH * 60 + endM;

            // Manejo de cruce de medianoche (ej. 23:00 a 00:00 o 01:00)
            if (endTotal <= startTotal) {
                endTotal += 1440; // Sumar 24 horas (1440 minutos)
            }

            return currentMinutes >= startTotal && currentMinutes < endTotal;
        });

        if (classToday) return classToday;

        // 2. (Opcional) Buscar clases de AYER que crucen la medianoche
        const prevDayIndex = (currentDayIndex === 0) ? 6 : currentDayIndex - 1;
        const prevDay = daysMap[prevDayIndex];
        const currentMinutesNextDay = currentMinutes + 1440; // 00:15 -> 1455

        const classYesterday = schedules.find(slot => {
            if (slot.day !== prevDay) return false;

            const [startH, startM] = slot.startTime.split(':').map(Number);
            const [endH, endM] = slot.endTime.split(':').map(Number);

            const startTotal = startH * 60 + startM;
            let endTotal = endH * 60 + endM;

            if (endTotal <= startTotal) {
                endTotal += 1440;
                // Verificamos si la hora actual (como día siguiente) cae en el rango
                return currentMinutesNextDay >= startTotal && currentMinutesNextDay < endTotal;
            }
            return false;
        });

        return classYesterday;
    };

    return { schedules, addScheduleSlot, deleteScheduleSlot, updateScheduleSlot, getCurrentActiveClass };
};
