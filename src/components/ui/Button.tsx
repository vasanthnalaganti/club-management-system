import { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'navy' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'teal';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] shadow-sm shadow-blue-950/15 focus-visible:ring-[#1D4ED8]',
  navy: 'bg-[#0F1F3D] text-white hover:bg-[#162B52] shadow-sm shadow-slate-900/15 focus-visible:ring-[#0F1F3D]',
  teal: 'bg-[#0D9488] text-white hover:bg-[#0F766E] shadow-sm shadow-teal-950/15 focus-visible:ring-[#0D9488]',
  secondary:
    'bg-[#EFF6FF] text-[#1D4ED8] border border-[#DBEAFE] hover:bg-[#DBEAFE]/70 focus-visible:ring-[#1D4ED8]',
  outline:
    'bg-white text-[#0F172A] border border-[#E2E8F0] hover:border-[#1D4ED8]/50 hover:text-[#1D4ED8] hover:bg-[#F8FAFC] focus-visible:ring-[#1D4ED8]',
  ghost:
    'bg-transparent text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F1F3D] focus-visible:ring-[#1D4ED8]',
  danger: 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 focus-visible:ring-red-500',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 min-h-[38px] text-xs sm:text-sm rounded-lg gap-1.5',
  md: 'px-4 py-2.5 min-h-[42px] text-sm rounded-xl gap-2',
  lg: 'px-5 sm:px-6 py-3 min-h-[46px] text-sm sm:text-base rounded-xl gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 whitespace-nowrap ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
