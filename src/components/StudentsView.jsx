/**
 * @file StudentsView.jsx
 * @description Vista administrativa para la gestión de alumnos.
 * Facilita el registro de nuevos usuarios, edición de datos existentes y generación de códigos QR únicos.
 */

import React from 'react';
import { Users, UserPlus, CheckCircle, Edit, Trash2, QrCode } from 'lucide-react';
import { downloadQR } from '../utils/helpers';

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
                        onChange={e => setCurrentStudent({ ...currentStudent, name: e.target.value.toUpperCase() })}
                        className="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#702427]/30 outline-none transition-all"
                        required
                    />
                    <input
                        type="text"
                        placeholder="Grado/Grupo"
                        value={currentStudent.grade}
                        onChange={e => setCurrentStudent({ ...currentStudent, grade: e.target.value.toUpperCase() })}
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
                            <th className="p-4 whitespace-nowrap text-center">QR</th>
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
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${student.currentStatus === 'fuera'
                                        ? 'bg-gray-100 text-gray-600'
                                        : 'bg-green-100 text-green-800'
                                        }`}>
                                        {student.currentStatus === 'fuera' ? '⚪ FUERA' : `🟢 ${student.currentStatus}`}
                                    </span>
                                </td>
                                <td className="p-4 text-center">
                                    <button
                                        onClick={() => {
                                            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${student.id}`;
                                            const filename = `QR_Alumno_${student.name.replace(/\s+/g, '_')}.png`;
                                            downloadQR(qrUrl, filename, showNotification);
                                        }}
                                        onMouseEnter={() => setHoveredQR({ id: student.id, name: student.name, grade: student.grade, type: 'student' })}
                                        onMouseLeave={() => setHoveredQR(null)}
                                        className="text-gray-400 hover:text-[#702427] transition-colors"
                                        title="Clic para descargar QR"
                                    >
                                        <QrCode className="w-5 h-5 mx-auto" />
                                    </button>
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
