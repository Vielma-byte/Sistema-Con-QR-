/**
 * @file MainLayout.jsx
 * @description Componente de diseño principal que encapsula la navegación y la estructura base.
 */
import React from 'react';
import { QrCode, Settings, XCircle } from 'lucide-react';

export default function MainLayout({ children, view, setView, isDemoMode, errorMessage }) {
    return (
        <div className="min-h-screen bg-slate-50 text-gray-800 font-sans">
            {/* BARRA SUPERIOR */}
            <nav className="bg-white border-b border-gray-200 px-6 py-4 flex flex-col md:flex-row justify-between items-center sticky top-0 z-50 gap-4 shadow-sm">
                <div className="flex items-center gap-3 w-full md:w-auto justify-center md:justify-start">
                    <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-full object-cover shadow-md border-2 border-slate-100" />
                    <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
                        Asist<span className="text-[#702427]">QR</span>
                    </h1>
                </div>

                {/* TABS PRINCIPALES */}
                <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
                    <button
                        onClick={() => setView('scanner')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${view === 'scanner' ? 'bg-[#702427] text-white shadow-md' : 'text-gray-500 hover:bg-gray-200'}`}
                    >
                        <QrCode className="w-4 h-4" /> Escáner
                    </button>
                    <button
                        onClick={() => setView('admin')}
                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${view === 'admin' ? 'bg-[#702427] text-white shadow-md' : 'text-gray-500 hover:bg-gray-200'}`}
                    >
                        <Settings className="w-4 h-4" /> Administración
                    </button>
                </div>
            </nav>

            {/* FEEDBACK (Global) */}
            {isDemoMode && (
                <div className="bg-amber-50 border-b border-amber-200 text-amber-700 px-6 py-2 text-xs text-center font-bold">
                    🛡️ MODO DEMO
                </div>
            )}

            {/* ERROR MESSAGE (Global) */}
            {errorMessage && (
                <div className="bg-red-600 text-white px-6 py-4 text-sm text-center font-bold flex justify-center items-center gap-3 animate-slide-up">
                    <XCircle className="w-5 h-5 flex-shrink-0" />
                    {errorMessage}
                </div>
            )}

            <main className="max-w-6xl mx-auto p-6">
                {children}
            </main>

            {/* ESTILOS GLOBALES (Portados de App.jsx) */}
            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes fadeIn { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
                .animate-fadeIn { animation: fadeIn 0.5s ease-out; }
                @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .animate-slide-up { animation: slideUp 0.3s ease-out; }
            `}} />
        </div>
    );
}
