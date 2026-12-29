import { ReactNode } from 'react';

export type BadgeTone = 'primary' | 'navy' | 'teal' | 'neutral' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  children: ReactNode;
  className?: string;
  tone?: BadgeTone;
}

const toneStyles: Record<BadgeTone, string> = {
  primary: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
  navy: 'bg-[#0F1F3D]/8 text-[#0F1F3D] border-[#0F1F3D]/15',
  teal: 'bg-[#F0FDFA] text-[#0F766E] border-[#CCFBF1]',
  neutral: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
};

export function Badge({ children, className = '', tone = 'primary' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold rounded-full border whitespace-nowrap ${toneStyles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
