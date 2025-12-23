# Documentación Técnica - Sistema QR (AsistQR)

Este documento detalla la arquitectura modular del proyecto, describiendo la responsabilidad de cada carpeta, archivo y componente.

## 🏗️ Arquitectura General
El proyecto sigue una estructura de **Separación de Responsabilidades (SoC)**, dividiendo la lógica de negocio de la interfaz de usuario y la configuración.

---

## 📂 Directorio `src/config`
Contiene las configuraciones de servicios externos. centralizar esto facilita cambios de entorno (desarrollo vs producción).

- **`firebase.js`**:
    - Inicializa la aplicación de Firebase.
    - Exporta las instancias de `auth` (autenticación) y `db` (Firestore).
    - Define la variable `isDemoMode` para pruebas locales sin conexión a la nube.

---

## 📂 Directorio `src/hooks` (Lógica de Negocio)
Utiliza Hooks personalizados para encapsular la lógica compleja y el estado global.

- **`useAuth.js`**: 
    - Maneja la autenticación anónima automática.
    - Gestiona el estado del `user` actual.
- **`useStudents.js`**: 
    - Gestiona el CRUD (crear, leer, actualizar, borrar) de estudiantes.
    - Se suscribe en tiempo real a la colección de Firestore para mantener la lista actualizada.
- **`useLogs.js`**: 
    - Escucha los movimientos de entrada/salida en tiempo real.
    - Implementa la lógica para generar y descargar el reporte en formato CSV.

---

## 📂 Directorio `src/components` (Interfaz de Usuario)
Componentes visuales puros que reciben datos y funciones a través de `props`.

### Vistas Principales
- **`ScannerView.jsx`**: 
    - Implementa la lógica de la cámara con `html5-qrcode`.
    - Maneja el "de-bounce" de escaneos para evitar registros duplicados accidentales.
    - Muestra el estado del escaneo (éxito/error) al usuario.
- **`StudentsView.jsx`**: 
    - Renderiza el directorio de alumnos en una tabla.
    - Gestiona el formulario para registrar o editar estudiantes.
    - Permite la previsualización y descarga de códigos QR.
- **`LogsView.jsx`**: 
    - Muestra la tabla del historial de movimientos.
    - Contiene el botón de exportación de reportes.

### Componentes de Soporte (UI)
- **`Notification.jsx`**: Sistema de "Toasts" para mensajes temporales (éxito, error, advertencia).
- **`ConfirmationModal.jsx`**: Diálogo de seguridad para acciones críticas como eliminar alumnos.
- **`QRPreview.jsx`**: Capa flotante (overlay) que muestra el código QR ampliado cuando pasas el ratón por encima de la imagen pequeña.

---

## 📂 Directorio `src/utils`
- **`helpers.js`**: 
    - `formatDate`: Convierte timestamps de Firebase a un formato legible en México (DD/MM/AAAA HH:MM).
    - `playBeep`: Genera sonidos de sistema usando la Web Audio API para dar feedback auditivo al escanear.

---

## 📄 Archivo Maestro: `App.jsx`
Ahora actúa como el **Orquestador Principal**. Su única función es:
1. Instanciar los hooks de lógica (`useAuth`, `useStudents`, `useLogs`).
2. Gestionar la navegación sencilla entre pestañas (Escáner vs Administración).
3. Pasar la lógica y los datos a los componentes UI.
4. Definir los estilos globales interactivos (animaciones CSS).

---

## 🚀 Flujo de Datos
1. El usuario escanea un código en `ScannerView`.
2. `App.js` procesa el código buscando al estudiante en la lista de `useStudents`.
3. Si lo encuentra, `App.js` actualiza el estado del estudiante en Firestore y crea un nuevo registro en la colección de `logs`.
4. Gracias a las suscripciones `onSnapshot` en los hooks, la UI se actualiza automáticamente en todos los dispositivos conectados.
