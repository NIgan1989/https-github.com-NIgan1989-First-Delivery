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
            border border-gray-200 dark:border-brand-dark-700 
            focus:border-brand-yellow-500 focus:ring-1 focus:ring-brand-yellow-500/20
            text-gray-900 dark:text-white text-[15px]
            rounded-xl outline-none transition-all duration-200
            disabled:opacity-50 disabled:cursor-not-allowed
            placeholder-gray-400 dark:placeholder-gray-600
            ${leftIcon ? 'pl-10' : 'pl-3.5'} 
            ${error ? 'border-error bg-error/5 focus:border-error focus:ring-error/20' : 'hover:border-gray-300 dark:hover:border-brand-dark-600'}
            h-11 pr-3.5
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