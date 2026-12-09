import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  fullWidth?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  hint,
  leftIcon,
  rightSlot,
  fullWidth = true,
  className = '',
  id,
  ...props
}) => {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`${fullWidth ? 'w-full' : ''} ${className}`}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
        </label>
      )}
      <div className="relative group">
        {leftIcon && (
          <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-gray-700 dark:group-focus-within:text-gray-200 transition-colors">
            {leftIcon}
          </div>
        )}
        <input
          id={id}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy}
          className={`field disabled:opacity-50 disabled:cursor-not-allowed ${leftIcon ? 'pl-10' : ''} ${rightSlot ? 'pr-11' : ''} ${
            error ? '!border-error focus:!ring-error/15' : ''
          }`}
          {...props}
        />
        {rightSlot && <div className="absolute inset-y-0 right-2 flex items-center">{rightSlot}</div>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-error">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-gray-500">{hint}</p>
      ) : null}
    </div>
  );
};
