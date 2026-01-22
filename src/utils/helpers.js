/**
 * @file helpers.js
 * @description Funciones auxiliares reutilizables en toda la aplicación.
 * Incluye utilidades para formateo de fechas y generación de feedback auditivo.
 */

/**
 * Convierte un objeto Timestamp de Firebase o una fecha estándar en un string legible.
 * @param {Object|Date} timestamp - El timestamp a formatear proveniente de Firestore o Date.now().
 * @returns {string} Fecha formateada en español (México) con formato DD/MM/AAAA, HH:MM:SS.
 */
export const formatDate = (timestamp) => {
    if (!timestamp) return 'Procesando...';
    // Firebase usa objetos con método .toDate(), de lo contrario usamos constructor New Date
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString('es-MX', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
};

/**
 * Genera un sonido de "beep" utilizando la Web Audio API del navegador.
 * Proporciona feedback auditivo inmediato tras un escaneo.
 * @param {string} type - El tipo de sonido ('success' para éxito, cualquier otro para error).
 */
export const playBeep = (type = 'success') => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return; // Si el navegador no soporta Audio API, no hacemos nada

    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
        // Sonido agudo y corto: indica que el escaneo fue exitoso y el alumno reconocido.
        osc.frequency.value = 1200;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.1);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
    } else {
        // Sonido grave y más largo: indica un error o que el código no existe en la base de datos.
        osc.frequency.value = 300;
        osc.type = 'sawtooth';
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    }
};

/**
 * Descarga una imagen desde una URL (útil para QRs).
 * @param {string} url - URL de la imagen.
 * @param {string} filename - Nombre del archivo a guardar.
 * @param {Function} showNotification - (Opcional) Función para mostrar notificaciones.
 */
export const downloadQR = async (url, filename, showNotification) => {
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
        console.error("Error al descargar QR:", error);
        if (showNotification) {
            showNotification("No se pudo descargar el código QR. Intente más tarde.", "error");
        } else {
            alert("Error técnico al descargar el archivo.");
        }
    }
};
