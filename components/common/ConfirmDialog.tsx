import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useConfirmStore } from '../../store/useConfirmStore';

export const ConfirmDialog: React.FC = () => {
  const { pending, resolve } = useConfirmStore();

  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') resolve(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pending, resolve]);

  if (!pending) return null;
  const isDanger = pending.tone === 'danger';

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => resolve(false)}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 p-6 space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${isDanger ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600'}`}>
              <AlertTriangle size={20} />
            </div>
            <div className="space-y-1 text-right">
              <h3 id="confirm-dialog-title" className="text-lg font-extrabold text-slate-900">
                {pending.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{pending.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => resolve(false)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 -mt-2 -ml-2"
            aria-label="סגור"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => resolve(false)}
            className="flex-1 min-h-[44px] px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm transition-colors whitespace-nowrap"
          >
            {pending.cancelLabel || 'ביטול'}
          </button>
          <button
            type="button"
            onClick={() => resolve(true)}
            className={`flex-1 min-h-[44px] px-4 rounded-2xl font-bold text-sm text-white transition-colors whitespace-nowrap ${isDanger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-600 hover:bg-brand-700'}`}
          >
            {pending.confirmLabel || 'אישור'}
          </button>
        </div>
      </div>
    </div>
  );
};
