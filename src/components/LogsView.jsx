import React from 'react';
import { History, Download, LogIn, LogOut } from 'lucide-react';
import { formatDate } from '../utils/helpers';

const LogsView = ({ logs, downloadReport }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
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
                        <th className="p-4 whitespace-nowrap">Maestro</th>
                        <th className="p-4 whitespace-nowrap">Acción</th>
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
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);

export default LogsView;
