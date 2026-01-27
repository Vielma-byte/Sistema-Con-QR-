import React, { useState } from 'react';
import { History, Download, LogIn, LogOut, Monitor, Trash2 } from 'lucide-react';
import { formatDate } from '../utils/helpers';

export default function LogsView({ logs, downloadReport, updateLogComputerNumber, deleteLog, deleteLogsByPeriod, countLogsByPeriod }) {
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [bulkDeletePeriod, setBulkDeletePeriod] = useState('day');
    const [bulkDeleteDate, setBulkDeleteDate] = useState(new Date().toISOString().split('T')[0]);
    const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
    const [bulkDeleteCount, setBulkDeleteCount] = useState(0);

    // Calcular cantidad de registros a eliminar cuando cambia el período o fecha
    const updateBulkDeleteCount = () => {
        if (countLogsByPeriod && bulkDeleteDate) {
            const count = countLogsByPeriod(bulkDeletePeriod, new Date(bulkDeleteDate));
            setBulkDeleteCount(count);
        }
    };

    // Actualizar contador cuando cambian los parámetros
    React.useEffect(() => {
        updateBulkDeleteCount();
    }, [bulkDeletePeriod, bulkDeleteDate, logs]);

    const handleBulkDelete = async () => {
        const deleted = await deleteLogsByPeriod(bulkDeletePeriod, new Date(bulkDeleteDate));
        setShowBulkDeleteConfirm(false);
        setBulkDeleteCount(0);
    };

    const getPeriodLabel = () => {
        switch (bulkDeletePeriod) {
            case 'day': return 'del día';
            case 'week': return 'de la semana';
            case 'month': return 'del mes';
            default: return '';
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {/* Sección de eliminación masiva */}
            <div className="p-6 border-b border-gray-100 bg-red-50">
                <h4 className="font-semibold text-red-800 mb-4 flex items-center gap-2">
                    <Trash2 className="w-5 h-5" /> Eliminación Masiva de Registros
                </h4>
                <div className="flex flex-col sm:flex-row gap-4 items-end">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Período
                        </label>
                        <select
                            value={bulkDeletePeriod}
                            onChange={(e) => setBulkDeletePeriod(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                        >
                            <option value="day">Día</option>
                            <option value="week">Semana</option>
                            <option value="month">Mes</option>
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Fecha de Referencia
                        </label>
                        <input
                            type="date"
                            value={bulkDeleteDate}
                            onChange={(e) => setBulkDeleteDate(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                        />
                    </div>
                    <div className="flex-1">
                        <div className="bg-white border border-gray-300 rounded-lg px-4 py-2 text-center">
                            <div className="text-xs text-gray-500 mb-1">Registros a eliminar</div>
                            <div className="text-2xl font-bold text-red-600">{bulkDeleteCount}</div>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowBulkDeleteConfirm(true)}
                        disabled={bulkDeleteCount === 0}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center gap-2"
                    >
                        <Trash2 className="w-4 h-4" /> Eliminar
                    </button>
                </div>
            </div>

            {/* Modal de confirmación para eliminación masiva */}
            {showBulkDeleteConfirm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
                        <h3 className="text-xl font-bold text-gray-900 mb-4">Confirmar Eliminación Masiva</h3>
                        <p className="text-gray-600 mb-6">
                            ¿Estás seguro de que deseas eliminar <span className="font-bold text-red-600">{bulkDeleteCount} registros</span> {getPeriodLabel()}?
                        </p>
                        <p className="text-sm text-gray-500 mb-6">
                            Esta acción no se puede deshacer.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setShowBulkDeleteConfirm(false)}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-medium transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleBulkDelete}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                            >
                                Eliminar {bulkDeleteCount} Registros
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center bg-gray-50 gap-4">
                <h3 className="font-bold text-gray-700 flex items-center gap-2">
                    <History className="w-5 h-5" /> Registro de Movimientos
                </h3>
                <button
                    onClick={downloadReport}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors w-full sm:w-auto justify-center"
                >
                    <Download className="w-4 h-4" /> Exportar a Excel (CSV)
                </button>
            </div>
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                <table className="w-full text-left">
                    <thead className="bg-white sticky top-0 shadow-sm z-10">
                        <tr className="text-gray-500 font-medium text-sm border-b">
                            <th className="p-4 whitespace-nowrap">Hora</th>
                            <th className="p-4 whitespace-nowrap">Alumno/Maestro</th>
                            <th className="p-4 whitespace-nowrap">Grado/Rol</th>
                            <th className="p-4 whitespace-nowrap">Materia</th>
                            <th className="p-4 whitespace-nowrap">Equipo #</th>
                            <th className="p-4 whitespace-nowrap">Maestro</th>
                            <th className="p-4 whitespace-nowrap">Acción</th>
                            <th className="p-4 whitespace-nowrap">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm">
                        {logs.map(log => (
                            <tr key={log.id} className="hover:bg-gray-50">
                                <td className="p-4 text-gray-500 font-mono text-xs">
                                    {formatDate(log.timestamp)}
                                </td>
                                <td className="p-4 font-medium text-gray-900">{log.studentName}</td>
                                <td className="p-4 text-gray-600">{log.grade}</td>
                                <td className="p-4 text-gray-800 font-medium">{log.subject || '-'}</td>
                                <td className="p-4">
                                    <div className="flex items-center gap-2">
                                        <Monitor className="w-4 h-4 text-gray-400" />
                                        <input
                                            type="text"
                                            defaultValue={log.computerNumber || ''}
                                            onBlur={(e) => {
                                                if (e.target.value !== log.computerNumber) {
                                                    updateLogComputerNumber(log.id, e.target.value);
                                                }
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.target.blur();
                                                }
                                            }}
                                            className="w-16 px-2 py-1 text-sm border border-gray-200 rounded focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-colors"
                                            placeholder="#"
                                        />
                                    </div>
                                </td>
                                <td className="p-4 text-gray-600 text-xs">{log.teacherName || '-'}</td>
                                <td className="p-4">
                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${log.action === 'dentro' || log.action.includes('Impartiendo')
                                        ? 'bg-green-50 text-green-700 border border-green-200'
                                        : 'bg-orange-50 text-orange-700 border border-orange-200'
                                        }`}>
                                        {log.action === 'dentro' || log.action.includes('Impartiendo') ? <LogIn className="w-3 h-3" /> : <LogOut className="w-3 h-3" />}
                                        {log.action === 'dentro' || (log.action && log.action.includes('Impartiendo')) ? 'ENTRADA' : 'SALIDA'}
                                    </span>
                                </td>
                                <td className="p-4">
                                    {deleteConfirm === log.id ? (
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => {
                                                    deleteLog(log.id);
                                                    setDeleteConfirm(null);
                                                }}
                                                className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded transition-colors"
                                            >
                                                Confirmar
                                            </button>
                                            <button
                                                onClick={() => setDeleteConfirm(null)}
                                                className="px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white text-xs rounded transition-colors"
                                            >
                                                Cancelar
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => setDeleteConfirm(log.id)}
                                            className="p-1 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded transition-colors"
                                            title="Eliminar registro"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
