import React, { useState } from 'react';
import { Calendar, Trash2, Clock, Plus, Edit, Save, X } from 'lucide-react';

export default function SchedulesView({ schedules, addScheduleSlot, deleteScheduleSlot, updateScheduleSlot, teachers }) {
    // Estado local del formulario
    const [newSlot, setNewSlot] = useState({
        day: 'Lunes',
        startTime: '',
        endTime: '',
        subject: '',
        group: '',
        teacherId: '' // Guardamos ID para buscar detalles
    });
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

    const handleTeacherChange = (e) => {
        const teacherId = e.target.value;
        setNewSlot(prev => ({ ...prev, teacherId }));
    };

    const handleEdit = (slot) => {
        // Intentar recuperar el ID del maestro basado en el nombre (ya que almacenamos el nombre)
        const teacherObj = teachers.find(t => t.name === slot.teacherName);

        setNewSlot({
            day: slot.day,
            startTime: slot.startTime,
            endTime: slot.endTime,
            subject: slot.subject,
            group: slot.group,
            teacherId: teacherObj ? teacherObj.id : ''
        });
        setEditingId(slot.id);
        setIsEditing(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancel = () => {
        setIsEditing(false);
        setEditingId(null);
        setNewSlot({
            day: 'Lunes',
            startTime: '',
            endTime: '',
            subject: '',
            group: '',
            teacherId: ''
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Encontrar datos del maestro seleccionado
        const selectedTeacher = teachers.find(t => t.id === newSlot.teacherId);
        if (!selectedTeacher) return;

        const slotData = {
            day: newSlot.day,
            startTime: newSlot.startTime,
            endTime: newSlot.endTime,
            subject: newSlot.subject,
            group: newSlot.group,
            teacherName: selectedTeacher.name,
            specialty: selectedTeacher.specialty
        };

        if (isEditing && editingId) {
            updateScheduleSlot(editingId, slotData);
            handleCancel(); // Reset y salir de modo edición
        } else {
            addScheduleSlot(slotData);
            // Reset parcial
            setNewSlot(prev => ({
                ...prev,
                startTime: '',
                endTime: '',
                subject: '',
                group: '',
                teacherId: ''
            }));
        }
    };

    // Agrupar horarios por día
    const sortedSchedules = [...schedules].sort((a, b) => {
        return a.startTime.localeCompare(b.startTime);
    });

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-[#702427]" />
                        {isEditing ? 'Editar Clase' : 'Configuración de Horario'}
                    </h3>
                    {isEditing && (
                        <button onClick={handleCancel} className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1">
                            <X className="w-4 h-4" /> Cancelar Edición
                        </button>
                    )}
                </div>

                {/* FORMULARIO */}
                <form onSubmit={handleSubmit} className={`p-4 rounded-lg border transition-colors ${isEditing ? 'bg-orange-50 border-orange-200' : 'bg-gray-50 border-gray-200'}`}>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
                        <div className="col-span-1">
                            <label className="text-xs font-bold text-gray-500 uppercase">Día</label>
                            <select
                                className="w-full mt-1 p-2 text-sm border border-gray-300 rounded-md"
                                value={newSlot.day}
                                onChange={e => setNewSlot({ ...newSlot, day: e.target.value })}
                            >
                                {days.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                        <div className="col-span-1">
                            <label className="text-xs font-bold text-gray-500 uppercase">Inicio</label>
                            <input
                                type="time"
                                required
                                className="w-full mt-1 p-2 text-sm border border-gray-300 rounded-md"
                                value={newSlot.startTime}
                                onChange={e => setNewSlot({ ...newSlot, startTime: e.target.value })}
                            />
                        </div>
                        <div className="col-span-1">
                            <label className="text-xs font-bold text-gray-500 uppercase">Fin</label>
                            <input
                                type="time"
                                required
                                className="w-full mt-1 p-2 text-sm border border-gray-300 rounded-md"
                                value={newSlot.endTime}
                                onChange={e => setNewSlot({ ...newSlot, endTime: e.target.value })}
                            />
                        </div>
                        <div className="col-span-1 md:col-span-3 lg:col-span-3">
                            <label className="text-xs font-bold text-gray-500 uppercase">Maestro Encargado</label>
                            <select
                                required
                                className="w-full mt-1 p-2 text-sm border border-gray-300 rounded-md"
                                value={newSlot.teacherId}
                                onChange={handleTeacherChange}
                            >
                                <option value="">-- Seleccionar Maestro --</option>
                                {teachers.map(t => (
                                    <option key={t.id} value={t.id}>{t.name} - {t.specialty}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-span-1 md:col-span-3 lg:col-span-3">
                            <label className="text-xs font-bold text-gray-500 uppercase">Materia / Asignatura</label>
                            <input
                                type="text"
                                required
                                placeholder="Ej. Química Orgánica I"
                                className="w-full mt-1 p-2 text-sm border border-gray-300 rounded-md"
                                value={newSlot.subject}
                                onChange={e => setNewSlot({ ...newSlot, subject: e.target.value.toUpperCase() })}
                            />
                        </div>
                        <div className="col-span-1 md:col-span-3 lg:col-span-3">
                            <label className="text-xs font-bold text-gray-500 uppercase">Grupo</label>
                            <input
                                type="text"
                                required
                                placeholder="Ej. 3° A"
                                className="w-full mt-1 p-2 text-sm border border-gray-300 rounded-md"
                                value={newSlot.group}
                                onChange={e => setNewSlot({ ...newSlot, group: e.target.value.toUpperCase() })}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2">
                        {isEditing && (
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="px-6 py-2 bg-white text-gray-600 border border-gray-300 text-sm font-bold rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                Cancelar
                            </button>
                        )}
                        <button
                            type="submit"
                            className={`px-6 py-2 text-white text-sm font-bold rounded-lg transition-colors flex items-center gap-2 ${isEditing ? 'bg-orange-600 hover:bg-orange-700' : 'bg-[#702427] hover:bg-[#5a1d20]'}`}
                        >
                            {isEditing ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                            {isEditing ? 'Guardar Cambios' : 'Agregar Clase'}
                        </button>
                    </div>
                </form>
            </div>

            {/* VISUALIZADOR DE HORARIO */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {days.map(day => {
                    const daySlots = sortedSchedules.filter(s => s.day === day);
                    if (daySlots.length === 0) return null;

                    return (
                        <div key={day} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            <div className="bg-gray-100 px-4 py-2 border-b border-gray-200 font-bold text-gray-700 flex justify-between items-center">
                                <span>{day}</span>
                                <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{daySlots.length} clases</span>
                            </div>
                            <div className="divide-y divide-gray-100">
                                {daySlots.map(slot => (
                                    <div key={slot.id} className={`p-4 hover:bg-gray-50 transition-colors group relative ${editingId === slot.id ? 'bg-orange-50' : ''}`}>
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="text-xs font-bold text-[#702427] flex items-center gap-1 bg-red-50 px-2 py-0.5 rounded">
                                                <Clock className="w-3 h-3" />
                                                {slot.startTime} - {slot.endTime}
                                            </span>
                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                                <button
                                                    onClick={() => handleEdit(slot)}
                                                    className="text-gray-400 hover:text-blue-600 p-1"
                                                    title="Editar"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => deleteScheduleSlot(slot.id)}
                                                    className="text-gray-400 hover:text-red-500 p-1"
                                                    title="Eliminar"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                        <h4 className="font-bold text-gray-800 text-sm">{slot.subject}</h4>
                                        <div className="text-xs text-gray-500 mt-1 flex flex-col gap-0.5">
                                            <span>Grupo: <strong className="text-gray-700">{slot.group}</strong></span>
                                            <span>Prof: {slot.teacherName}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
