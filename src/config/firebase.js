/**
 * @file firebase.js
 * @description Configuración e inicialización de los servicios de Firebase para el Sistema QR.
 * Centraliza la conexión con Firestore (Base de Datos) y Auth (Autenticación).
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

/**
 * Configuración del proyecto de Firebase obtenida desde el panel de control.
 * Estos valores permiten identificar y conectar la app con los servicios en la nube.
 */
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID
};


// Inicializar la aplicación de Firebase
const app = initializeApp(firebaseConfig);

/** 
 * Exportación de instancias para ser usadas globalmente en hooks y componentes.
 */
export const auth = getAuth(app);      // Maneja el inicio de sesión y validación de usuarios
export const db = getFirestore(app);   // Permite interactuar con la base de datos Firestore en tiempo real
export const isDemoMode = false;       // Bandera para deshabilitar la conexión real y usar datos de prueba
