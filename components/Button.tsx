import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
  fullWidth?: boolean;
  isLoading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  isLoading = false,
  size = 'md',
  leftIcon,
  rightIcon,
  className = '', 
  disabled,
  ...props 
}) => {
  const baseStyles = "relative font-bold tracking-wide transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 disabled:cursor-not-allowed flex items-center justify-center gap-2 rounded-2xl focus-visible:outline-none focus-visible:shadow-focus";
  
  const sizes = {
    sm: "h-10 px-4 text-xs",
    md: "h-13 px-6 text-sm",
    lg: "h-16 px-8 text-base"
  };

  const variants = {
    primary: "bg-brand-yellow-500 text-brand-dark-900 hover:bg-brand-yellow-400 shadow-lg shadow-brand-yellow-500/20 hover:shadow-brand-yellow-500/40 border border-brand-yellow-400/20",
    secondary: "bg-brand-dark-800 text-gray-200 border border-brand-dark-700 hover:bg-brand-dark-700 hover:border-brand-dark-600 shadow-sm",
    danger: "bg-error/10 text-error border border-error/20 hover:bg-error/20",
    outline: "bg-transparent border-2 border-brand-dark-200 dark:border-brand-dark-700 text-gray-600 dark:text-gray-400 hover:border-brand-yellow-500 hover:text-brand-yellow-500",
    ghost: "bg-transparent text-gray-500 hover:text-brand-yellow-500 hover:bg-brand-yellow-500/10"
  };

  return (
    <button 
      className={`
        ${baseStyles} 
        ${sizes[size]} 
        ${variants[variant]} 
        ${fullWidth ? 'w-full' : ''} 
        ${className}
      `}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : leftIcon}
      
      {children}
      
      {!isLoading && rightIcon}
    </button>
  );
};