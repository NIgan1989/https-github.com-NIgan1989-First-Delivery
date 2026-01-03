
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  const baseStyles = "relative h-13 px-6 rounded-2xl font-bold tracking-tight transition-all duration-200 active:scale-[0.96] disabled:opacity-50 disabled:active:scale-100 disabled:cursor-not-allowed flex items-center justify-center";
  
  const variants = {
    primary: "bg-brand-yellow text-brand-dark hover:bg-yellow-400 shadow-[0_4px_12px_-2px_rgba(255,193,7,0.4)]",
    secondary: "bg-gray-800 text-gray-200 border border-gray-700 hover:bg-gray-700",
    danger: "bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20",
    outline: "bg-transparent border-2 border-gray-700 text-gray-400 hover:border-brand-yellow hover:text-brand-yellow"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};