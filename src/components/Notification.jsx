import React from 'react';
import { XCircle, CheckCircle } from 'lucide-react';

const Notification = ({ notification }) => {
    if (!notification) return null;

    const iconMap = {
        error: <XCircle className="w-5 h-5" />,
        warning: <div className="w-5 h-5 font-bold text-lg">!</div>,
        success: <CheckCircle className="w-5 h-5" />
    };

    const styleMap = {
        error: 'bg-red-50 border-red-200 text-red-800',
        warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
        success: 'bg-green-50 border-green-200 text-green-800'
    };

    return (
        <div className={`fixed bottom-6 right-6 px-6 py-4 rounded-xl shadow-2xl border flex items-center gap-3 animate-slide-up z-50 ${styleMap[notification.type]}`}>
            {iconMap[notification.type]}
            <span className="font-medium">{notification.message}</span>
        </div>
    );
};

export default Notification;
