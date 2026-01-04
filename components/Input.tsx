import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Input: React.FC<InputProps> = ({ 
  label, 
  error, 
  leftIcon, 
  fullWidth = true, 
  className = '', 
  ...props 
}) => {
  return (
    <div className={`${fullWidth ? 'w-full' : ''} ${className}`}>
      {label && (
        <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2 ml-1">
          {label}
        </label>
      )}
      <div className="relative group">
        {leftIcon && (
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-brand-yellow-500 transition-colors">
            {leftIcon}
          </div>
        )}
        <input
          className={`
            w-full bg-brand-dark-50 dark:bg-brand-dark-900 
            border-2 border-transparent focus:border-brand-yellow-500/50 
            focus:shadow-focus
            text-gray-900 dark:text-white font-medium 
            rounded-2xl outline-none transition-all duration-200
            disabled:opacity-50 disabled:cursor-not-allowed
            placeholder-gray-400 dark:placeholder-gray-600
            ${leftIcon ? 'pl-11' : 'pl-4'} 
            ${error ? 'border-error/50 bg-error/5 focus:border-error' : 'hover:bg-brand-dark-100 dark:hover:bg-brand-dark-800'}
            h-13 pr-4
          `}
          {...props}
        />
      </div>
      {error && (
        <p className="mt-1.5 ml-1 text-xs font-bold text-error animate-slide-up">
          {error}
        </p>
      )}
    </div>
  );
};