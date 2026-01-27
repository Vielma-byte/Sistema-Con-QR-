# 🏫 AsistQR - Sistema de Control de Asistencia con QR

¡Bienvenido a **AsistQR**! Este es un sistema web full-stack diseñado para modernizar el control de acceso y asistencia de alumnos mediante el uso de códigos QR dinámicos. Es ideal para instituciones educativas que buscan una solución rápida, segura y fácil de administrar.

🔗 **Demo en vivo:** [https://sistema-qr-eduaccess.web.app](https://sistema-qr-eduaccess.web.app)

---

## 🚀 Características Principales

- **🔍 Escaneo en Tiempo Real:** Utiliza la cámara de cualquier dispositivo para escanear QRs con feedback visual y auditivo instantáneo.
- **👥 Gestión de Usuarios:** Control total de Alumnos y Maestros (CRUD) con roles diferenciados.
- **📅 Horarios Dinámicos:** Asignación de materias y profesores a franjas horarias específicas.
- **🔐 Control de Asistencia Inteligente:**
    - Validación segura de entrada/salida basada en el horario actual.
    - **Persistencia de Estado:** Seguimiento en tiempo real de quién está "Dentro" o "Fuera".
    - **Auto-Checkout:** Cierre automático de asistencia al finalizar la clase para alumnos y maestros.
    - **Registro de Equipos:** Asignación manual del número de computadora para cada estudiante.
- **📜 Historial de Movimientos:** Registro detallado de entradas, salidas y materias impartidas.
- **🗑️ Gestión de Registros:**
    - **Eliminación Individual:** Botón de eliminación con confirmación para cada registro.
    - **Eliminación Masiva:** Elimina registros por día, semana o mes con vista previa del conteo.
- **📊 Reportes:** Exportación de logs a formato CSV compatible con Excel para un análisis posterior.
- **🔤 Consistencia de Datos:** Conversión automática a mayúsculas para nombres, materias y grupos.
- **📱 Responsivo:** Interfaz optimizada para computadoras, tablets y teléfonos móviles.
- **🛡️ Seguridad:** Credenciales protegidas mediante variables de entorno y reglas de seguridad de Firestore.

---

## 🛠️ Tecnologías Utilizadas

- **Frontend:** [React](https://reactjs.org/) + [Vite](https://vitejs.dev/)
- **Estilos:** [Tailwind CSS](https://tailwindcss.com/)
- **Iconos:** [Lucide React](https://lucide.dev/)
- **Base de Datos y Auth:** [Firebase](https://firebase.google.com/) (Firestore & Authentication)
- **Lector QR:** [html5-qrcode](https://github.com/mebjas/html5-qrcode)

---

## 📦 Instalación y Configuración Local

Si deseas clonar este proyecto y ejecutarlo en tu máquina local, sigue estos pasos:

### 1. Clonar el repositorio
```bash
git clone https://github.com/Vielma-byte/Sistema-Con-QR-.git
cd Sistema-Con-QR-
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
Crea un archivo llamado `.env` en la raíz del proyecto y añade tus credenciales de Firebase. Puedes guiarte por el archivo `.env.example` (si existe) o usar el siguiente formato:

```env
VITE_FIREBASE_API_KEY=tu_api_key
VITE_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu_proyecto_id
VITE_FIREBASE_STORAGE_BUCKET=tu_proyecto.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
VITE_FIREBASE_APP_ID=tu_app_id
```

### 4. Ejecutar en modo desarrollo
```bash
npm run dev
```
La aplicación estará disponible en `http://localhost:5173`.

---

## ✨ Funcionalidades Destacadas

### 📋 Registro de Número de Equipo
Después de escanear el QR de un estudiante, el administrador puede asignar manualmente el número de computadora en la que se encuentra. Esta información se incluye en los reportes CSV exportados.

### 🗑️ Eliminación de Registros

#### Eliminación Individual
Cada registro en el historial cuenta con un botón de eliminación (ícono de papelera). Al hacer clic, se muestra una confirmación inline con botones "Confirmar" y "Cancelar" para prevenir eliminaciones accidentales.

#### Eliminación Masiva por Período
Nueva sección en la vista de Registros que permite eliminar múltiples entradas de una sola vez:
- **Selector de Período**: Elige entre Día, Semana o Mes.
- **Fecha de Referencia**: Selecciona la fecha específica para el período.
- **Vista Previa**: Contador en tiempo real que muestra cuántos registros serán eliminados.
- **Confirmación de Seguridad**: Modal con información detallada antes de ejecutar la eliminación.

### 🔤 Normalización de Datos
Todos los campos de texto (nombres de estudiantes, maestros, materias, grupos) se convierten automáticamente a MAYÚSCULAS tanto en el frontend como en el backend, garantizando consistencia en la base de datos.

---

## 🌐 Despliegue

Para generar la versión de producción y desplegar en Firebase Hosting:

1. **Compilar el proyecto:**
   ```bash
   npm run build
   ```
2. **Desplegar:**
   ```bash
   firebase deploy
   ```

---

## 📂 Estructura del Proyecto

El proyecto sigue una arquitectura modular para facilitar su mantenimiento:
- **`src/config`**: Inicialización de servicios (Firebase).
- **`src/components`**: Componentes UI reutilizables (StudentsView, TeachersView, SchedulesView, LogsView, QRScanner).
- **`src/hooks`**: Lógica de negocio y estado:
  - `useAuth.js`: Autenticación de usuarios.
  - `useStudents.js`: CRUD de estudiantes con validación y normalización.
  - `useTeachers.js`: Gestión de maestros.
  - `useSchedules.js`: Administración de horarios y clases activas.
  - `useLogs.js`: Registro de asistencia, eliminación individual/masiva, y exportación.
  - `useAppLogic.js`: Orquestador central que integra todos los hooks.
- **`src/utils`**: Funciones de utilidad y helpers (formatDate, playBeep).

---

## 📄 Licencia

Este proyecto fue desarrollado con fines educativos para la carrera de Ingeniería en Sistemas Computacionales (ISC).

---
*Desarrollado con ❤️ para mejorar la gestión escolar.*
