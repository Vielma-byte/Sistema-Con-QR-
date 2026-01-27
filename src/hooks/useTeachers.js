/**
 * @file useTeachers.js
 * @description Hook encargado de la gestión de la colección de maestros en Firestore.
 * Contiene la lógica CRUD (Crear, Leer, Actualizar, Borrar).
 */

import { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, isDemoMode } from '../config/firebase';

/**
 * Hook useTeachers
 * @param {Object} user - Usuario autenticado.
 * @param {Function} setErrorMessage - Para reportar errores.
 * @param {Function} showNotification - Para mostrar Toasts.
 */
export const useTeachers = (user, setErrorMessage, showNotification) => {
    const [teachers, setTeachers] = useState([]);

    useEffect(() => {
        if (!user) return;

        if (isDemoMode) {
            setTeachers([
                { id: '101', name: 'Profesor X', specialty: 'Química', createdAt: Date.now() },
                { id: '102', name: 'Maestra Y', specialty: 'Física', createdAt: Date.now() }
            ]);
            return;
        }

        const teachersRef = collection(db, 'teachers');
        const unsubTeachers = onSnapshot(teachersRef, (snapshot) => {
            const teachersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setTeachers(teachersData);
        }, (error) => {
            console.error("Firestore Error (Teachers):", error);
            setErrorMessage(`Error de sincronización de maestros: ${error.message}`);
        });

        return () => unsubTeachers();
    }, [user, setErrorMessage]);

    const saveTeacher = async (teacherData, isEditing, setIsEditing, setTeacherForm) => {
        if (!teacherData.name || !teacherData.specialty) return;

        // SANITIZACIÓN: Convertir a MAYÚSCULAS
        const teacherToSave = {
            ...teacherData,
            name: teacherData.name.toUpperCase(),
            specialty: teacherData.specialty.toUpperCase()
        };

        if (isDemoMode) {
            if (isEditing && teacherToSave.id) {
                setTeachers(prev => prev.map(t => t.id === teacherToSave.id ? { ...t, ...teacherToSave } : t));
            } else {
                setTeachers(prev => [...prev, { ...teacherToSave, id: `demo-t-${Date.now()}`, createdAt: Date.now() }]);
            }
            showNotification('Maestro guardado (Demo)', 'success');
            setIsEditing(false);
            setTeacherForm({ name: '', specialty: '', id: '' });
            return;
        }

        try {
            if (isEditing && teacherToSave.id) {
                await updateDoc(doc(db, 'teachers', teacherToSave.id), {
                    name: teacherToSave.name,
                    specialty: teacherToSave.specialty
                });
            } else {
                await addDoc(collection(db, 'teachers'), {
                    name: teacherToSave.name,
                    specialty: teacherToSave.specialty,
                    createdAt: serverTimestamp()
                });
            }
            setTeacherForm({ name: '', specialty: '', id: '' });
            setIsEditing(false);
            showNotification('Maestro guardado correctamente.', 'success');
        } catch (err) {
            console.error(err);
            setErrorMessage(`Fallo al guardar maestro: ${err.message}`);
            showNotification('Error al guardar maestro.', 'error');
        }
    };

    const deleteTeacher = async (id) => {
        if (isDemoMode) {
            setTeachers(prev => prev.filter(t => t.id !== id));
            showNotification('Maestro eliminado (Demo).', 'success');
            return;
        }
        try {
            await deleteDoc(doc(db, 'teachers', id));
            showNotification('Maestro eliminado correctamente.', 'success');
        } catch (err) {
            setErrorMessage(`No se pudo eliminar el maestro: ${err.message}`);
            showNotification('Error al eliminar maestro.', 'error');
        }
    };

    return { teachers, saveTeacher, deleteTeacher };
};
