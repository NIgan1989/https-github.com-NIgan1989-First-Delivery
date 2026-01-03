import React, { useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastProps {
  message: string;
  type?: ToastType;
  onClose: () => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'info', onClose, duration = 3000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      default: return 'ℹ️';
    }
  };

  const getColors = () => {
    switch (type) {
      case 'success': return 'bg-green-500 shadow-green-500/30';
      case 'error': return 'bg-red-500 shadow-red-500/30';
      case 'warning': return 'bg-orange-500 shadow-orange-500/30';
      default: return 'bg-blue-500 shadow-blue-500/30';
    }
  };

  return (
    <div className="fixed top-4 right-4 z-[200] animate-slide-in-right">
      <div className={`${getColors()} text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 min-w-[300px] backdrop-blur-md bg-opacity-90`}>
        <span className="text-xl">{getIcon()}</span>
        <p className="font-bold text-sm">{message}</p>
        <button 
          onClick={onClose}
          className="ml-auto text-white/60 hover:text-white transition-colors"
        >
          ✕
        </button>
      </div>
    </div>
  );
};
