import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../../services/AppContext';

export function ToastContainer() {
  const { toasts, removeToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-3 w-[calc(100vw-2.5rem)] max-w-sm"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : toast.variant === 'warning' ? (
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <Info className="h-5 w-5 text-[#1D4ED8] shrink-0 mt-0.5" />
          );

        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-lg shadow-[#0F172A]/10"
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#0F172A]">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="p-1 rounded-md text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
