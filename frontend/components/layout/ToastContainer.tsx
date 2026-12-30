import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAppStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isErr = toast.variant === 'error';
        const isOk = toast.variant === 'success';
        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 rounded-xl border border-white/14 bg-[#0E1730]/96 backdrop-blur-md p-3.5 shadow-xl shadow-black/50 text-slate-100"
          >
            {isErr ? (
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            ) : isOk ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss message"
              className="text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
