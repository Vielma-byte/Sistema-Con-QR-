import React, { useState } from 'react';
import { UserPlus, Trash2, Edit, Save, QrCode } from 'lucide-react';
import { downloadQR } from '../utils/helpers';

export default function TeachersView({ teachers, saveTeacher, deleteTeacher, setHoveredQR, currentActiveClass }) {
    const [isEditing, setIsEditing] = useState(false);
    const [currentTeacher, setCurrentTeacher] = useState({ name: '', specialty: '', id: '' });

    const handleSubmit = (e) => {
        e.preventDefault();
        saveTeacher(currentTeacher, isEditing, setIsEditing, setCurrentTeacher);
    };

    const handleEdit = (teacher) => {
        setCurrentTeacher(teacher);
        setIsEditing(true);
    };

    const handleCancel = () => {
        setIsEditing(false);
        setCurrentTeacher({ name: '', specialty: '', id: '' });
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#702427]" />
                    Registro de Maestros
                </h3>
            </div>

            {/* FORMULARIO */}
            <form onSubmit={handleSubmit} className="mb-8 bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nombre Completo</label>
                        <input
                            type="text"
                            required
                            placeholder="Ej. Ing. Juan Pérez"
                            value={currentTeacher.name}
                            onChange={(e) => setCurrentTeacher({ ...currentTeacher, name: e.target.value.toUpperCase() })}
                            className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#702427] focus:border-transparent text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Especialidad</label>
                        <input
                            type="text"
                            required
                            placeholder="Ej. Química Analítica"
                            value={currentTeacher.specialty}
                            onChange={(e) => setCurrentTeacher({ ...currentTeacher, specialty: e.target.value.toUpperCase() })}
                            className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#702427] focus:border-transparent text-sm"
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-2">
                    {isEditing && (
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancelar
                        </button>
                    )}
                    <button
                        type="submit"
                        className="px-4 py-2 text-sm font-bold text-white bg-[#702427] rounded-lg hover:bg-[#5a1d20] flex items-center gap-2 transition-colors"
                    >
                        {isEditing ? <Save className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                        {isEditing ? 'Guardar Cambios' : 'Registrar Maestro'}
                    </button>
                </div>
            </form>

            {/* LISTA TARJETAS (Móvil) / TABLA (Escritorio) */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b">
                        <tr>
                            <th className="px-4 py-3">Nombre</th>
                            <th className="px-4 py-3">Especialidad</th>
                            <th className="px-4 py-3">Estado Actual</th>
                            <th className="px-4 py-3 text-center">QR</th>
                            <th className="px-4 py-3 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {teachers.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="px-4 py-8 text-center text-gray-400">
                                    No hay maestros registrados aún.
                                </td>
                            </tr>
                        ) : (
                            teachers.map((teacher) => {
                                // Determinar estado basado en persistencia (QR escaneado)
                                const isTeaching = teacher.currentStatus && teacher.currentStatus !== 'Disponible';
                                const activeSubject = isTeaching ? teacher.currentStatus : null;

                                return (
                                    <tr key={teacher.id} className="bg-white border-b hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3 font-medium text-gray-900">{teacher.name}</td>
                                        <td className="px-4 py-3">
                                            <span className="bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded-full font-semibold border border-blue-100">
                                                {teacher.specialty}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${isTeaching
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-gray-100 text-gray-500'
                                                }`}>
                                                {isTeaching ? `🟢 Impartiendo: ${activeSubject}` : '⚪ Disponible'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <button
                                                onClick={() => {
                                                    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${teacher.id}`;
                                                    const filename = `QR_Maestro_${teacher.name.replace(/\s+/g, '_')}.png`;
                                                    downloadQR(qrUrl, filename);
                                                }}
                                                onMouseEnter={() => setHoveredQR({ id: teacher.id, name: teacher.name, grade: 'Docente', type: 'teacher' })}
                                                onMouseLeave={() => setHoveredQR(null)}
                                                className="text-gray-400 hover:text-[#702427] transition-colors"
                                                title="Clic para descargar QR"
                                            >
                                                <QrCode className="w-5 h-5 mx-auto" />
                                            </button>
                                        </td>
                                        <td className="px-4 py-3 text-right flex justify-end gap-2">
                                            <button
                                                onClick={() => handleEdit(teacher)}
                                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                                title="Editar"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => deleteTeacher(teacher.id)}
                                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                                title="Eliminar"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
