/**
 * @file StudentsView.jsx
 * @description Vista administrativa para la gestión de alumnos.
 * Facilita el registro de nuevos usuarios, edición de datos existentes y generación de códigos QR únicos.
 */

import React from 'react';
import { Users, UserPlus, CheckCircle, Edit, Trash2 } from 'lucide-react';

/**
 * Componente Directorio de Alumnos
 * @param {Object} props - Todas las propiedades necesarias para el CRUD y navegación.
 */
const StudentsView = ({
    students,           // Lista de alumnos cargada desde Firestore.
    isEditing,          // Booleano: indica si el formulario está en modo "Edición".
    currentStudent,     // Estudiante seleccionado para editar.
    setCurrentStudent,  // Función para actualizar campos del formulario.
    handleSaveStudent,  // Lógica de guardado (enviada desde App.js).
    startEdit,          // Prepara el formulario con los datos de un alumno.
    handleDeleteStudent,// Dispara el modal de confirmación de borrado.
    setIsEditing,       // Alterna entre modo registro y modo edición.
    setHoveredQR,       // Controla el overlay de previsualización de QR.
    showNotification    // Sistema de alertas Toast.
}) => {

    /**
     * Descarga la imagen del código QR de forma local en el dispositivo.
     * @param {string} url - URL de la API que genera el código QR.
     * @param {string} filename - Nombre bajo el cual se guardará el archivo.
     */
    const downloadQR = async (url, filename) => {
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

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

            {/* ENCABEZADO: Título y contador global */}
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h3 className="font-bold text-gray-700 flex items-center gap-2">
                    <Users className="w-5 h-5" /> Directorio de Alumnos
                </h3>
                <div className="text-sm text-gray-500 font-medium">Registrados: {students.length}</div>
            </div>

            {/* SECCIÓN FORMULARIO: Adaptable para crear o actualizar */}
            <div className="p-6 bg-[#702427]/5 border-b border-[#702427]/10">
                <h4 className="text-sm font-semibold text-[#702427] mb-3 uppercase tracking-wider">
                    {isEditing ? '🔧 Editar Alumno en Sistema' : '➕ Registrar Nuevo Alumno'}
                </h4>
                <form onSubmit={handleSaveStudent} className="flex flex-col md:flex-row gap-4">
                    <input
                        type="text"
                        placeholder="Nombre Completo"
                        value={currentStudent.name}
                        onChange={e => setCurrentStudent({ ...currentStudent, name: e.target.value })}
                        className="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#702427]/30 outline-none transition-all"
                        required
                    />
                    <input
                        type="text"
                        placeholder="Grado/Grupo"
                        value={currentStudent.grade}
                        onChange={e => setCurrentStudent({ ...currentStudent, grade: e.target.value })}
                        className="w-full md:w-48 px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#702427]/30 outline-none transition-all"
                        required
                    />
                    <button type="submit" className="bg-[#702427] hover:bg-[#5a1d20] text-white px-6 py-2 rounded-lg font-medium transition-colors shadow-sm flex items-center justify-center gap-2">
                        {isEditing ? <CheckCircle className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                        {isEditing ? 'Actualizar' : 'Registrar'}
                    </button>
                    {isEditing && (
                        <button
                            type="button"
                            onClick={() => { setIsEditing(false); setCurrentStudent({ name: '', grade: '', id: '' }); }}
                            className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg transition-colors"
                        >
                            Cancelar
                        </button>
                    )}
                </form>
            </div>

            {/* TABLA PRINCIPAL: Listado detallado de estudiantes */}
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 text-gray-500 font-medium text-sm">
                        <tr>
                            <th className="p-4 whitespace-nowrap">Nombre Completo</th>
                            <th className="p-4 whitespace-nowrap">Grado</th>
                            <th className="p-4 whitespace-nowrap">Estado Actual</th>
                            <th className="p-4 whitespace-nowrap">Código QR / ID</th>
                            <th className="p-4 text-right whitespace-nowrap">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm">
                        {students.map(student => (
                            <tr key={student.id} className="hover:bg-gray-50 group transition-colors">
                                <td className="p-4 font-semibold text-gray-900">{student.name}</td>
                                <td className="p-4 text-gray-600">{student.grade}</td>
                                <td className="p-4">
                                    {/* Badge con color condicional: Verde para adentro, Gris para fuera */}
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${student.currentStatus === 'dentro'
                                        ? 'bg-green-100 text-green-800'
                                        : 'bg-gray-100 text-gray-600'
                                        }`}>
                                        {student.currentStatus === 'dentro' ? '🟢 EN LABORATORIO' : '⚪ FUERA'}
                                    </span>
                                </td>
                                <td className="p-4">
                                    <div className="flex items-center gap-2">
                                        <code className="bg-gray-100 px-2 py-1 rounded text-xs select-all w-20 truncate border font-mono" title={student.id}>
                                            {student.id}
                                        </code>
                                        {/* El QR se genera dinámicamente usando una API externa basada en el ID único del alumno */}
                                        <img
                                            src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${student.id}`}
                                            alt="QR del alumno"
                                            title="Ver / Descargar"
                                            onMouseEnter={() => setHoveredQR(student.id)}
                                            onMouseLeave={() => setHoveredQR(null)}
                                            onClick={() => downloadQR(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${student.id}`, `QR_${student.name.replace(/\s+/g, '_')}.png`)}
                                            className="w-8 h-8 border rounded hover:shadow-lg transition-all scale-100 hover:scale-110 cursor-alias"
                                        />
                                    </div>
                                </td>
                                <td className="p-4 text-right">
                                    <button onClick={() => startEdit(student)} className="text-[#702427] hover:text-[#5a1d20] mr-3 transition-colors p-1" title="Editar datos">
                                        <Edit className="w-5 h-5" />
                                    </button>
                                    <button onClick={() => handleDeleteStudent(student.id)} className="text-red-400 hover:text-red-600 transition-colors p-1" title="Borrar de la base de datos">
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mensaje si la lista está vacía */}
            {students.length === 0 && (
                <div className="p-12 text-center text-gray-400">
                    <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p>No hay alumnos registrados en el sistema.</p>
                </div>
            )}
        </div>
    );
};

export default StudentsView;
