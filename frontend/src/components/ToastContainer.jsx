import React from 'react';
import { AlertOctagon, CheckCircle2, Info, X } from 'lucide-react';

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-md w-full">
      {toasts.map((toast) => {
        const isError = toast.type === 'error' || toast.type === 'critical';
        const isSuccess = toast.type === 'success';

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border p-4 shadow-xl backdrop-blur-xl animate-in slide-in-from-bottom-5 duration-200 ${
              isError
                ? 'border-rose-700/80 bg-rose-950/90 text-rose-200'
                : isSuccess
                ? 'border-emerald-700/80 bg-emerald-950/90 text-emerald-200'
                : 'border-slate-700 bg-slate-900/90 text-slate-200'
            }`}
          >
            {isError ? (
              <AlertOctagon className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
            ) : isSuccess ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
            )}

            <div className="flex-1 text-xs">
              <div className="font-bold text-white text-sm">{toast.title}</div>
              <div className="mt-1 leading-relaxed opacity-90">{toast.message}</div>
            </div>

            <button
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-white shrink-0 p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
