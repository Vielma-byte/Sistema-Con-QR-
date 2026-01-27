/**
 * @file useStudents.js
 * @description Hook encargado de la gestión de la colección de alumnos en Firestore.
 * Contiene la lógica CRUD (Crear, Leer, Actualizar, Borrar) y validaciones de negocio.
 */

import { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, isDemoMode } from '../config/firebase';

/**
 * Hook useStudents
 * @param {Object} user - Usuario autenticado (necesario para habilitar suscripción).
 * @param {Function} setErrorMessage - Para reportar errores de base de datos.
 * @param {Function} showNotification - Para mostrar Toasts de éxito o advertencia.
 */
export const useStudents = (user, setErrorMessage, showNotification) => {
    const [students, setStudents] = useState([]);

    /**
     * EFECTO: Suscripción en tiempo real.
     * Escucha cualquier cambio en la colección 'students' y actualiza el estado local automáticamente.
     */
    useEffect(() => {
        if (!user) return;

        // Carga de datos mock para pruebas locales.
        if (isDemoMode) {
            setStudents([
                { id: '12345', name: 'Alumno de Prueba 1', grade: '1° A', currentStatus: 'fuera' },
                { id: '67890', name: 'Alumno de Prueba 2', grade: '2° B', currentStatus: 'dentro' }
            ]);
            return;
        }

        const studentsRef = collection(db, 'students');
        const unsubStudents = onSnapshot(studentsRef, (snapshot) => {
            const studentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setStudents(studentsData);
            setErrorMessage(null); // Limpiar errores si la conexión es exitosa.
        }, (error) => {
            console.error("Firestore Error (Students):", error);
            setErrorMessage(`Error de sincronización de alumnos: ${error.message}`);
        });

        return () => unsubStudents();
    }, [user, setErrorMessage]);

    /**
     * LÓGICA: Guardar o Actualizar Alumno.
     * Valida duplicados y gestiona la escritura en Firestore.
     */
    const saveStudent = async (currentStudent, isEditing, setIsEditing, setCurrentStudent) => {
        if (!currentStudent.name || !currentStudent.grade) return;

        // SANITIZACIÓN: Convertir a MAYÚSCULAS
        const studentToSave = {
            ...currentStudent,
            name: currentStudent.name.toUpperCase(),
            grade: currentStudent.grade.toUpperCase()
        };

        // Validación de negocio: No permitir nombres duplicados para evitar confusiones.
        const isDuplicate = students.some(s =>
            s.name.trim() === studentToSave.name.trim() &&
            s.id !== studentToSave.id
        );

        if (isDuplicate) {
            showNotification('Ya existe un registro con este nombre exacto.', 'warning');
            return;
        }

        // Simulación en modo Demo.
        if (isDemoMode) {
            if (isEditing && studentToSave.id) {
                setStudents(prev => prev.map(s => s.id === studentToSave.id ? { ...s, ...studentToSave } : s));
            } else {
                setStudents(prev => [...prev, { ...studentToSave, id: `demo-${Date.now()}`, currentStatus: 'fuera' }]);
            }
            showNotification('Operación exitosa (Modo Simulación)', 'success');
            setIsEditing(false);
            setCurrentStudent({ name: '', grade: '', id: '' });
            return;
        }

        try {
            if (isEditing && studentToSave.id) {
                // ACTUALIZACIÓN
                await updateDoc(doc(db, 'students', studentToSave.id), {
                    name: studentToSave.name,
                    grade: studentToSave.grade
                });
            } else {
                // CREACIÓN: Se añade con estado 'fuera' por defecto.
                await addDoc(collection(db, 'students'), {
                    name: studentToSave.name,
                    grade: studentToSave.grade,
                    currentStatus: 'fuera',
                    createdAt: serverTimestamp()
                });
            }
            setCurrentStudent({ name: '', grade: '', id: '' });
            setIsEditing(false);
            showNotification('Los datos del alumno han sido guardados.', 'success');
        } catch (err) {
            console.error(err);
            setErrorMessage(`Fallo al guardar en base de datos: ${err.message}`);
            showNotification(`Error: ${err.message}`, 'error');
        }
    };

    /**
     * LÓGICA: Borrado físico.
     * Elimina el documento del alumno de la base de datos.
     */
    const deleteStudent = async (id) => {
        if (isDemoMode) {
            setStudents(prev => prev.filter(s => s.id !== id));
            showNotification('Alumno eliminado del estado local.', 'success');
            return;
        }
        try {
            await deleteDoc(doc(db, 'students', id));
            showNotification('El alumno ha sido eliminado correctamente del sistema.', 'success');
        } catch (err) {
            setErrorMessage(`No se pudo eliminar el registro: ${err.message}`);
            showNotification('Error al intentar eliminar el registro.', 'error');
        }
    };

    return { students, setStudents, saveStudent, deleteStudent };
};
