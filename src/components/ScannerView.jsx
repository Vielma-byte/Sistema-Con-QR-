/**
 * @file ScannerView.jsx
 * @description Componente encargado de gestionar la cámara y el escaneo de códigos QR.
 * Utiliza la librería html5-qrcode para el reconocimiento visual y maneja el flujo de feedback al usuario.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle, XCircle, LogIn, LogOut } from 'lucide-react';

/** 
 * VARIABLES GLOBALES FUERA DEL COMPONENTE
 * Se mantienen fuera para persistir entre re-renderizados sin disparar efectos innecesarios.
 */
const scanHistory = new Map();         // Controla el tiempo de espera (1 min) por cada código para evitar duplicados.
let isGlobalProcessing = false;        // Bloqueo de seguridad para no procesar múltiples códigos a la vez.
let globalScannerInstance = null;      // Referencia única al motor de la cámara.

/**
 * Componente Principal del Escáner
 * @param {Function} onScan - Función padre ejecutada cuando se detecta un QR válido.
 * @param {Object} scanStatus - Objeto que contiene el resultado visual del último escaneo.
 */
const ScannerView = ({ onScan, scanStatus }) => {
    // --- ESTADOS LOCALES ---
    const [isScannerReady, setIsScannerReady] = useState(false); // Estado de inicialización de la cámara.
    const [cameraError, setCameraError] = useState(null);        // Almacena errores de permisos o hardware.
    const [cameras, setCameras] = useState([]);                  // Lista de dispositivos de video disponibles.
    const [selectedCameraId, setSelectedCameraId] = useState('');// Cámara actualmente en uso.

    // Referencia al callback onScan para evitar cierres (closures) obsoletos en el motor asíncrono.
    const onScanRef = useRef(onScan);
    const [isProcessing, setIsProcessing] = useState(false); // Estado visual de "Procesando" tras un escaneo.

    // Referencia para evitar fugas de memoria si el componente se desmonta mientras se inicializa la cámara.
    const isMountedRef = useRef(true);

    useEffect(() => {
        onScanRef.current = onScan;
    }, [onScan]);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    /**
     * EFECTO: Descubrimiento de hardware.
     * Al cargar el componente, solicita permiso y lista las cámaras disponibles.
     */
    useEffect(() => {
        Html5Qrcode.getCameras().then(devices => {
            if (isMountedRef.current && devices && devices.length) {
                setCameras(devices);
                // Prioriza la cámara trasera (environment) si existe, usualmente ideal para móviles.
                const backCamera = devices.find(device =>
                    device.label.toLowerCase().includes('back') ||
                    device.label.toLowerCase().includes('trasera') ||
                    device.label.toLowerCase().includes('environment')
                );
                const defaultCamera = backCamera ? backCamera.id : devices[devices.length - 1].id;
                setSelectedCameraId(defaultCamera);
            } else if (isMountedRef.current) {
                setCameraError("No se encontraron cámaras vinculadas al dispositivo.");
            }
        }).catch(err => {
            console.error("Error al obtener cámaras:", err);
            if (isMountedRef.current) setCameraError("Error de permisos: Asegúrese de permitir el acceso a la cámara.");
        });
    }, []);

    /**
     * EFECTO: Control de hardware.
     * Arranca o detiene el motor del escáner cuando cambia la cámara seleccionada.
     */
    useEffect(() => {
        if (selectedCameraId) {
            startCameraScanner(selectedCameraId);
        }
        return () => {
            stopCameraScanner();
        };
    }, [selectedCameraId]);

    /**
     * Inicializa el flujo de video y configura la lógica de reconocimiento.
     * @param {string} cameraId ID del dispositivo de video a utilizar.
     */
    const startCameraScanner = async (cameraId) => {
        await stopCameraScanner(); // Asegura que no haya otra instancia activa.

        if (!globalScannerInstance) {
            globalScannerInstance = new Html5Qrcode("reader");
        }

        if (isMountedRef.current) {
            setIsScannerReady(false);
            setCameraError(null);
            setIsProcessing(false);
        }
        isGlobalProcessing = false;

        try {
            await globalScannerInstance.start(
                cameraId,
                {
                    fps: 10,                 // Escanea 10 cuadros por segundo.
                    qrbox: { width: 250, height: 250 }, // Tamaño del cuadro de enfoque.
                    aspectRatio: 1.0
                },
                (decodedText) => {
                    // --- LÓGICA DE DETECCIÓN ---
                    if (!isMountedRef.current) return;
                    const now = Date.now();

                    // Bloqueo si el sistema está en pausa tras un escaneo previo.
                    if (isGlobalProcessing) return;

                    // CONTROL DE DUPLICADOS: No permite re-escanear el mismo código en menos de 1 minuto.
                    if (scanHistory.has(decodedText)) {
                        const lastTime = scanHistory.get(decodedText);
                        if (now - lastTime < 60000) return;
                    }

                    isGlobalProcessing = true;
                    scanHistory.set(decodedText, now);

                    // Pausa visual del video para confirmar la captura al usuario.
                    if (globalScannerInstance) {
                        globalScannerInstance.pause(true);
                    }
                    if (isMountedRef.current) setIsProcessing(true);

                    // Pequeño retardo para que el usuario perciba el cambio visual antes de registrar.
                    setTimeout(() => {
                        if (onScanRef.current) {
                            onScanRef.current(decodedText);
                        }

                        // Reinicia el escáner automáticamente tras 4.5 segundos.
                        setTimeout(() => {
                            if (globalScannerInstance && isMountedRef.current) {
                                try {
                                    globalScannerInstance.resume();
                                    setIsProcessing(false);
                                    isGlobalProcessing = false;
                                } catch (err) {
                                    console.error("Error al reanudar escáner:", err);
                                    setIsProcessing(false);
                                    isGlobalProcessing = false;
                                }
                            } else {
                                isGlobalProcessing = false;
                            }
                        }, 4500);
                    }, 500);
                },
                () => { /* Ignorar errores de lectura irrelevantes */ }
            );
            if (isMountedRef.current) setIsScannerReady(true);
        } catch (err) {
            console.error("Fallo al iniciar escáner:", err);
            if (isMountedRef.current) {
                setCameraError("No se pudo activar la cámara. Es posible que esté en uso por otra aplicación.");
                setIsScannerReady(false);
            }
        }
    };

    /**
     * Detiene la cámara y libera los recursos del sistema.
     */
    const stopCameraScanner = async () => {
        if (globalScannerInstance) {
            try {
                if (globalScannerInstance.isScanning) {
                    await globalScannerInstance.stop();
                }
                globalScannerInstance.clear();
            } catch (err) {
                console.error("Error al detener escáner:", err);
            }
            globalScannerInstance = null;
            if (isMountedRef.current) setIsScannerReady(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-start min-h-[70vh] p-4 animate-fadeIn gap-6 w-full">
            <div className="bg-white p-6 rounded-2xl shadow-xl w-full max-w-lg border border-gray-100 relative overflow-hidden mx-auto">
                <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Escáner de Cámara</h2>
                    <p className="text-gray-500 text-sm">Apunte la cámara al código QR del alumno</p>
                </div>

                {/* SELECTOR DE CÁMARA: Permite alternar entre frontal y trasera si hay varias */}
                <div className="flex flex-col items-center gap-4 mb-4">
                    {cameras.length > 0 && (
                        <select
                            value={selectedCameraId}
                            onChange={(e) => setSelectedCameraId(e.target.value)}
                            className="w-full max-w-xs px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#702427]"
                        >
                            {cameras.map(camera => (
                                <option key={camera.id} value={camera.id}>
                                    {camera.label || `Cámara ${camera.id.substr(0, 5)}...`}
                                </option>
                            ))}
                        </select>
                    )}
                </div>

                {/* CONTENEDOR DE VIDEO: Aquí se proyecta la imagen de la cámara */}
                <div className="min-h-[300px] bg-black rounded-xl border-2 border-gray-800 flex flex-col items-center justify-center overflow-hidden relative">
                    <div id="reader" className="w-full h-full"></div>

                    {/* ESTADO INICIAL: Cargando hardware */}
                    {!isScannerReady && !cameraError && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-white z-10">
                            <Camera className="w-10 h-10 text-[#702427] animate-pulse mb-2" />
                            <p className="text-sm text-gray-300">Inicializando cámara...</p>
                        </div>
                    )}

                    {/* OVERLAY DE PROCESAMIENTO: Aparece al capturar un código */}
                    {isProcessing && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm text-white z-20">
                            <CheckCircle className="w-12 h-12 text-green-400 mb-2 animate-bounce" />
                            <p className="text-lg font-bold">¡Código Leído!</p>
                            <p className="text-sm text-gray-200">Verificando en la base de datos...</p>
                        </div>
                    )}

                    {/* MENSAJE DE ERROR: Problemas técnicos o de permisos */}
                    {cameraError && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-white z-10 p-4 text-center">
                            <XCircle className="w-10 h-10 text-red-500 mb-2" />
                            <p className="text-sm text-red-300">{cameraError}</p>
                            <button
                                onClick={() => startCameraScanner(selectedCameraId)}
                                className="mt-4 px-4 py-2 bg-[#702427] rounded-lg text-sm hover:bg-[#5a1d20] text-white transition-colors"
                            >
                                Intentar reconectar
                            </button>
                        </div>
                    )}
                </div>

                {/* RESUMEN DEL ESCANEO: Muestra nombre y estado del alumno reconocido */}
                {scanStatus && (
                    <div className={`mt-6 p-4 rounded-xl border-l-4 animate-bounce-in shadow-lg ${scanStatus.type === 'success' ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500'}`}>
                        <div className="flex items-start">
                            {scanStatus.type === 'success' ? (
                                scanStatus.action === 'dentro' ? <LogIn className="text-green-600 w-8 h-8 mr-3" /> : <LogOut className="text-orange-600 w-8 h-8 mr-3" />
                            ) : (
                                <XCircle className="text-red-600 w-8 h-8 mr-3" />
                            )}
                            <div className="flex-1">
                                <h3 className={`font-bold text-lg ${scanStatus.type === 'success' ? 'text-green-800' : 'text-red-800'}`}>
                                    {scanStatus.message}
                                </h3>
                                {scanStatus.student && (
                                    <div className="mt-1">
                                        <p className="text-xl font-bold text-gray-900 leading-tight">{scanStatus.student.name}</p>
                                        <div className="flex justify-between items-center mt-1">
                                            <span className="text-sm text-gray-600 font-medium bg-white px-2 py-0.5 rounded border">{scanStatus.student.grade}</span>
                                            <span className="text-xs text-gray-400 font-mono">{new Date().toLocaleTimeString()}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ScannerView;
