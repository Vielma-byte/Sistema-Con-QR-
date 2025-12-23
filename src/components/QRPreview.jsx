import React from 'react';

const QRPreview = ({ hoveredQR }) => {
    if (!hoveredQR) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
            <div className="bg-white p-4 rounded-2xl shadow-2xl border border-gray-200 animate-bounce-in">
                <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${hoveredQR}`}
                    alt="QR Preview"
                    className="w-64 h-64"
                />
                <p className="text-center text-sm text-gray-500 mt-2 font-mono">{hoveredQR}</p>
            </div>
        </div>
    );
};

export default QRPreview;
