/**
 * @file useLogs.js
 * @description Gestiona el registro de eventos de entrada y salida (Historial).
 * Se encarga de la recuperación de datos históricos y de la exportación a Excel/CSV.
 */

import { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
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
     * EFECTO: Suscripción en vivo al historial.
     * Mantiene el panel de administración actualizado con los últimos movimientos.
     */
    useEffect(() => {
        if (!user) return;

        if (isDemoMode) {
            setLogs([
                { id: 'l1', studentName: 'Demo User', grade: '9°', action: 'dentro', timestamp: Date.now(), studentId: '123' }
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
        // Cabecera del archivo CSV.
        let csvContent = "data:text/csv;charset=utf-8,Fecha y Hora,Alumno,Grado,Acción,ID Sistema\n";

        // Iteración y limpieza de datos para evitar errores de formato en el CSV.
        logs.forEach(log => {
            const dateStr = log.timestamp ? formatDate(log.timestamp).replace(',', '') : 'N/A';
            const action = log.action === 'dentro' ? 'ENTRADA' : 'SALIDA';
            // Construcción de la fila.
            csvContent += `"${dateStr}","${log.studentName}","${log.grade}","${action}","${log.studentId}"\n`;
        });

        // Crear enlace de descarga dinámico.
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Reporte_Asistencia_${new Date().toLocaleDateString()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link); // Limpieza de DOM.
    };

    return { logs, setLogs, downloadReport };
};
