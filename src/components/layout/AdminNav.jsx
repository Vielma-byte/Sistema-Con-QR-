/**
 * @file AdminNav.jsx
 * @description Componente de navegación para el panel de administración.
 */
import React from 'react';
import { Users, Calendar, ClipboardList, UserCog } from 'lucide-react';

export default function AdminNav({ activeTab, setActiveTab }) {
    const tabs = [
        { id: 'students', label: 'Alumnos', icon: Users },
        { id: 'teachers', label: 'Maestros', icon: UserCog },
        { id: 'schedules', label: 'Horarios', icon: Calendar },
        { id: 'logs', label: 'Registros', icon: ClipboardList },
    ];

    return (
        <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-4">
            {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive
                                ? 'bg-white text-[#702427] shadow-sm border border-gray-200'
                                : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <Icon className="w-4 h-4" />
                        {tab.label}
                    </button>
                );
            })}
        </div>
    );
}
