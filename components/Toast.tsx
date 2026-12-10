import React, { useEffect } from 'react';
import { Icons } from './Icons';
import { useLanguage } from '../context/LanguageContext';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastProps {
  message: string;
  type?: ToastType;
  onClose: () => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'info', onClose, duration = 3000 }) => {
  const { t } = useLanguage();
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const styles = {
    success: { icon: Icons.CheckCircle, cls: 'text-success' },
    error: { icon: Icons.XCircle, cls: 'text-error' },
    warning: { icon: Icons.Alert, cls: 'text-warning' },
    info: { icon: Icons.Info, cls: 'text-sky-500' },
  }[type];
  const Icon = styles.icon;

  return (
    <div className="fixed top-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:top-6 z-[200] flex justify-center sm:block animate-slide-in-right" role={type === 'error' ? 'alert' : 'status'} aria-live="polite">
      <div className="flex items-center gap-3 w-full sm:w-auto sm:min-w-[320px] max-w-md pl-4 pr-2 py-3 rounded-2xl bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-raised">
        <Icon size={20} className={`${styles.cls} shrink-0`} />
        <p className="text-sm font-medium m-0 text-inherit flex-1">{message}</p>
        <button
          onClick={onClose}
          aria-label={t('ui.close')}
          className="w-8 h-8 rounded-full flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity"
        >
          <Icons.X size={16} />
        </button>
      </div>
    </div>
  );
};
