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
  const baseStyles = "relative font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 rounded-xl whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-950";
  
  const sizes = {
    sm: "h-9 px-3.5 text-sm",
    md: "h-11 px-5 text-[15px]",
    lg: "h-12 px-6 text-[15px]"
  };

  const variants = {
    primary: "bg-brand-yellow-500 text-gray-900 hover:bg-brand-yellow-400 shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)] border border-brand-yellow-600/30 dark:bg-brand-yellow-400 dark:hover:bg-brand-yellow-300 dark:border-transparent dark:shadow-none",
    secondary: "bg-white text-gray-900 border border-gray-200 hover:bg-gray-50 shadow-sm dark:bg-white/[0.06] dark:text-gray-200 dark:border-white/[0.06] dark:hover:bg-white/[0.1] dark:shadow-none",
    danger: "bg-error/10 text-error-dark dark:text-red-400 border border-error/20 hover:bg-error/15",
    outline: "bg-transparent border border-gray-300 dark:border-white/[0.07] text-gray-700 dark:text-gray-200 hover:border-gray-400 hover:bg-gray-50 dark:hover:bg-white/[0.05]",
    ghost: "bg-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-white/[0.05]"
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
        <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : leftIcon}
      
      {children}
      
      {!isLoading && rightIcon}
    </button>
  );
};