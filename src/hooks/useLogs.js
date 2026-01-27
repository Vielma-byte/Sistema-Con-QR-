/**
 * @file useLogs.js
 * @description Gestiona el registro de eventos de entrada y salida (Historial).
 * Se encarga de la recuperación de datos históricos y de la exportación a Excel/CSV.
 */

import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where, getDocs, writeBatch, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, isDemoMode } from '../config/firebase';
import { formatDate } from '../utils/helpers';

/**
 * Hook useLogs
 * @param {Object} user - Usuario para control de acceso.
 * @param {Function} setErrorMessage - Función para capturar fallos de red.
 */
export const useLogs = (user, setErrorMessage) => {
    const [logs, setLogs] = useState([]);

    /**
     * EFECTO: Limpieza automática semanal.
     * Al cargar el módulo, verifica y elimina registros con antigüedad mayor a 7 días.
     */
    useEffect(() => {
        if (!user || isDemoMode) return;

        const cleanupOldLogs = async () => {
            try {
                // Definir fecha límite: hace 7 días
                const oneWeekAgo = new Date();
                oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

                // Consulta: Logs anteriores a la fecha límite
                const q = query(collection(db, 'logs'), where('timestamp', '<', oneWeekAgo));
                const snapshot = await getDocs(q);

                if (snapshot.empty) return;

                console.log(`Iniciando limpieza: ${snapshot.size} registros antiguos encontrados.`);

                // Firestore Batch (límite 500 ops)
                const batch = writeBatch(db);
                snapshot.docs.forEach((doc) => {
                    batch.delete(doc.ref);
                });

                await batch.commit();
                console.log("Limpieza semanal completada exitosamente.");
            } catch (error) {
                console.error("Error en limpieza automática:", error);
                // No bloqueamos la UI por esto, solo logueamos.
            }
        };

        cleanupOldLogs();
    }, [user]);

    /**
     * EFECTO: Suscripción en vivo al historial.
     * Mantiene el panel de administración actualizado con los últimos movimientos.
     */
    useEffect(() => {
        if (!user) return;

        if (isDemoMode) {
            setLogs([
                { id: 'l1', studentName: 'Demo User', grade: '9°', action: 'dentro', timestamp: Date.now(), studentId: '123' },
                { id: 'l2', studentName: 'Demo User 2', grade: '9°', action: 'fuera', timestamp: Date.now() - 3600000, studentId: '456' }
            ]);
            return;
        }

        const logsRef = collection(db, 'logs');
        const unsubLogs = onSnapshot(logsRef, (snapshot) => {
            const logsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            // ORDENAMIENTO: Siempre mostrar el movimiento más reciente arriba.
            logsData.sort((a, b) => {
                const timeA = a.timestamp?.toDate ? a.timestamp.toDate().getTime() : 0;
                const timeB = b.timestamp?.toDate ? b.timestamp.toDate().getTime() : 0;
                return timeB - timeA;
            });
            setLogs(logsData);
        }, (error) => {
            console.error("Error al leer logs:", error);
            setErrorMessage(`No se pudo cargar el historial: ${error.message}`);
        });

        return () => unsubLogs();
    }, [user, setErrorMessage]);

    /**
     * LÓGICA: Exportación de datos.
     * Transforma el array de logs en un archivo CSV descargable compatible con Excel.
     */
    const downloadReport = () => {
        // Cabecera del archivo CSV
        // NOTA: 'Equipo #' contiene caracteres especiales (#), por lo que debemos codificar correctamente.
        let csvBody = "Fecha y Hora,Alumno/Maestro,Grado/Rol,Acción,Materia,Equipo #,Maestro Encargado\n";

        // Iteración y limpieza de datos para evitar errores de formato en el CSV.
        logs.forEach(log => {
            const dateStr = log.timestamp ? formatDate(log.timestamp).replace(',', '') : 'N/A';
            const action = log.action === 'dentro' ? 'ENTRADA' : (log.action === 'fuera' ? 'SALIDA' : log.action.toUpperCase());
            const subject = log.subject || '-';
            const computerNum = log.computerNumber || '-';
            const teacher = log.teacherName || '-';

            // Construcción de la fila.
            // Usamos encodeURIComponent para los contenidos ? No, el CSV standard usa comillas dobles.
            // Pero para la DATA URI, debemos codificar todo el string del CSV.
            csvBody += `"${dateStr}","${log.studentName}","${log.grade}","${action}","${subject}","${computerNum}","${teacher}"\n`;
        });

        // Crear enlace de descarga dinámico usando BOM y codificación URI correcta
        const bom = "\uFEFF"; // Byte Order Mark para que Excel abra UTF-8 correctamente
        const csvContent = bom + csvBody;
        const encodedUri = "data:text/csv;charset=utf-8," + encodeURIComponent(csvContent);

        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Reporte_Lab_${new Date().toLocaleDateString()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link); // Limpieza de DOM.
    };

    /**
     * Actualiza el número de computadora de un registro específico.
     * @param {string} logId - ID del documento log.
     * @param {string} number - Número de computadora.
     */
    const updateLogComputerNumber = async (logId, number) => {
        if (isDemoMode) {
            setLogs(prev => prev.map(log =>
                log.id === logId ? { ...log, computerNumber: number } : log
            ));
            return;
        }

        try {
            const logRef = doc(db, 'logs', logId);
            await updateDoc(logRef, { computerNumber: number });
        } catch (error) {
            console.error("Error updating computer number:", error);
            setErrorMessage("No se pudo actualizar el número de equipo.");
        }
    };

    /**
     * Elimina un registro del historial.
     * @param {string} logId - ID del documento log a eliminar.
     */
    const deleteLog = async (logId) => {
        if (isDemoMode) {
            setLogs(prev => prev.filter(log => log.id !== logId));
            return;
        }

        try {
            const logRef = doc(db, 'logs', logId);
            await deleteDoc(logRef);
        } catch (error) {
            console.error("Error deleting log:", error);
            setErrorMessage("No se pudo eliminar el registro.");
        }
    };

    /**
     * Elimina registros por período de tiempo.
     * @param {string} period - 'day', 'week', o 'month'
     * @param {Date} referenceDate - Fecha de referencia para el período
     * @returns {number} - Cantidad de registros eliminados
     */
    const deleteLogsByPeriod = async (period, referenceDate) => {
        // Calcular rango de fechas según el período
        const startDate = new Date(referenceDate);
        const endDate = new Date(referenceDate);

        switch (period) {
            case 'day':
                startDate.setHours(0, 0, 0, 0);
                endDate.setHours(23, 59, 59, 999);
                break;
            case 'week':
                // Obtener el inicio de la semana (domingo)
                const dayOfWeek = startDate.getDay();
                startDate.setDate(startDate.getDate() - dayOfWeek);
                startDate.setHours(0, 0, 0, 0);
                // Fin de la semana (sábado)
                endDate.setDate(startDate.getDate() + 6);
                endDate.setHours(23, 59, 59, 999);
                break;
            case 'month':
                startDate.setDate(1);
                startDate.setHours(0, 0, 0, 0);
                // Último día del mes
                endDate.setMonth(endDate.getMonth() + 1);
                endDate.setDate(0);
                endDate.setHours(23, 59, 59, 999);
                break;
            default:
                throw new Error('Período inválido');
        }

        if (isDemoMode) {
            const logsToDelete = logs.filter(log => {
                const logDate = log.timestamp?.toDate ? log.timestamp.toDate() : new Date(log.timestamp);
                return logDate >= startDate && logDate <= endDate;
            });
            setLogs(prev => prev.filter(log => {
                const logDate = log.timestamp?.toDate ? log.timestamp.toDate() : new Date(log.timestamp);
                return !(logDate >= startDate && logDate <= endDate);
            }));
            return logsToDelete.length;
        }

        try {
            // Consultar logs en el rango de fechas
            const q = query(
                collection(db, 'logs'),
                where('timestamp', '>=', startDate),
                where('timestamp', '<=', endDate)
            );
            const snapshot = await getDocs(q);

            if (snapshot.empty) return 0;

            // Eliminar en lote
            const batch = writeBatch(db);
            snapshot.docs.forEach((docSnap) => {
                batch.delete(docSnap.ref);
            });

            await batch.commit();
            return snapshot.size;
        } catch (error) {
            console.error("Error deleting logs by period:", error);
            setErrorMessage("No se pudieron eliminar los registros del período seleccionado.");
            return 0;
        }
    };

    /**
     * Cuenta registros en un período específico.
     * @param {string} period - 'day', 'week', o 'month'
     * @param {Date} referenceDate - Fecha de referencia
     * @returns {number} - Cantidad de registros en el período
     */
    const countLogsByPeriod = (period, referenceDate) => {
        const startDate = new Date(referenceDate);
        const endDate = new Date(referenceDate);

        switch (period) {
            case 'day':
                startDate.setHours(0, 0, 0, 0);
                endDate.setHours(23, 59, 59, 999);
                break;
            case 'week':
                const dayOfWeek = startDate.getDay();
                startDate.setDate(startDate.getDate() - dayOfWeek);
                startDate.setHours(0, 0, 0, 0);
                endDate.setDate(startDate.getDate() + 6);
                endDate.setHours(23, 59, 59, 999);
                break;
            case 'month':
                startDate.setDate(1);
                startDate.setHours(0, 0, 0, 0);
                endDate.setMonth(endDate.getMonth() + 1);
                endDate.setDate(0);
                endDate.setHours(23, 59, 59, 999);
                break;
            default:
                return 0;
        }

        return logs.filter(log => {
            const logDate = log.timestamp?.toDate ? log.timestamp.toDate() : new Date(log.timestamp);
            return logDate >= startDate && logDate <= endDate;
        }).length;
    };

    return { logs, setLogs, downloadReport, updateLogComputerNumber, deleteLog, deleteLogsByPeriod, countLogsByPeriod };
};
