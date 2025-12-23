/**
 * @file useAuth.js
 * @description Centraliza la lógica de seguridad y acceso del sistema.
 * Implementa un flujo de autenticación anónima para garantizar que solo usuarios con acceso a la app puedan escribir en Firestore.
 */

import { useState, useEffect } from 'react';
import { signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { auth, isDemoMode } from '../config/firebase';

/**
 * Hook useAuth
 * Gestiona el ciclo de vida de la sesión del usuario administrador/monitor.
 * @param {Function} setErrorMessage - Función para inyectar errores globales de conexión.
 * @returns {Object|null} Devuelve el objeto de usuario de Firebase una vez autenticado.
 */
export const useAuth = (setErrorMessage) => {
    // Estado que guarda los datos del usuario logueado.
    const [user, setUser] = useState(null);

    useEffect(() => {
        /**
         * Inicializa la conexión con Firebase Auth.
         * Intenta recuperar una sesión o iniciar una nueva de forma transparente.
         */
        const initAuth = async () => {
            // MODO DEMO: Simula una conexión instantánea sin red.
            if (isDemoMode) {
                setUser({ uid: 'demo-user-id', isAdmin: true, isAnonymous: true });
                return;
            }

            try {
                // SOPORTE TOKEN PERSONALIZADO: Útil si la app se integra con sistemas externos de login.
                if (typeof window.__initial_auth_token !== 'undefined' && window.__initial_auth_token) {
                    await signInWithCustomToken(auth, window.__initial_auth_token);
                } else {
                    // LOGIN ANÓNIMO: Permite usar la app sin pedir correo/contraseña (ideal para tablets locales).
                    await signInAnonymously(auth);
                }
            } catch (error) {
                console.error("Fallo crítico de autenticación:", error);
                setErrorMessage(`Error de servidor: No se pudo verificar la identidad (${error.message})`);
            }
        };

        initAuth();

        /**
         * Listener de Firebase: Se dispara en cada cambio de estado (login, logout, refresh).
         * Mantiene la variable `user` sincronizada con el backend en todo momento.
         */
        if (!isDemoMode && auth) {
            const unsubscribe = onAuthStateChanged(auth, (u) => {
                setUser(u);
                if (!u) {
                    setErrorMessage("Sesión caducada. Por favor, recargue la aplicación.");
                }
            });
            // Cleanup: Detener el listener al destruir el hook para ahorrar recursos.
            return () => unsubscribe();
        }
    }, [setErrorMessage]);

    return user;
};
