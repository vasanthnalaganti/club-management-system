import { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] px-6 py-10 text-center space-y-3">
      <div className="mx-auto h-12 w-12 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs flex items-center justify-center text-[#1D4ED8]">
        {icon}
      </div>
      <div className="space-y-1 max-w-sm mx-auto">
        <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">{title}</h3>
        <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
