import React from 'react';

const QRPreview = ({ hoveredQR }) => {
    if (!hoveredQR) return null;

    // Detect if hoveredQR is a simple string (legacy) or an object (new)
    const qrValue = typeof hoveredQR === 'object' ? hoveredQR.id : hoveredQR;
    const displayName = typeof hoveredQR === 'object' ? hoveredQR.name : hoveredQR;
    const displaySubtitle = typeof hoveredQR === 'object' ? hoveredQR.grade : '';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
            <div className="bg-white p-4 rounded-2xl shadow-2xl border border-gray-200 animate-bounce-in flex flex-col items-center">
                <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${qrValue}`}
                    alt="QR Preview"
                    className="w-64 h-64"
                />
                <div className="mt-2 text-center">
                    <p className="font-bold text-gray-800 text-lg">{displayName}</p>
                    {displaySubtitle && <p className="text-sm text-gray-500">{displaySubtitle}</p>}
                    <p className="text-xs text-gray-400 font-mono mt-1">{qrValue}</p>
                </div>
            </div>
        </div>
    );
};

export default QRPreview;
