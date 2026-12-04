import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const config = {
  success: {
    icon: CheckCircle2,
    bar: 'bg-park-500',
    iconClass: 'text-park-600',
    title: 'Success',
  },
  error: {
    icon: XCircle,
    bar: 'bg-rose-500',
    iconClass: 'text-rose-600',
    title: 'Something went wrong',
  },
  warning: {
    icon: AlertTriangle,
    bar: 'bg-amber-500',
    iconClass: 'text-amber-600',
    title: 'Attention needed',
  },
  info: {
    icon: Info,
    bar: 'bg-sky-500',
    iconClass: 'text-sky-600',
    title: 'Information',
  },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[120] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6">
      {toasts.map((toast) => {
        const { icon: Icon, bar, iconClass, title } = config[toast.type] || config.info;
        return (
          <div
            key={toast.id}
            className="pointer-events-auto relative flex w-full max-w-sm animate-slide-up items-start gap-3 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 pr-3 shadow-lift"
            role="status"
          >
            <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-50 ${iconClass}`}>
              <Icon size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-navy-950">{toast.title || title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
            <span className={`absolute bottom-0 left-0 h-0.5 w-full ${bar} origin-left`} />
          </div>
        );
      })}
    </div>
  );
}
