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
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => resolve(false)}
    >
      <div
        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${isDanger ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600'}`}>
              <AlertTriangle size={17} />
            </div>
            <div className="space-y-1 text-right">
              <h3 id="confirm-dialog-title" className="text-base font-extrabold text-slate-900 leading-snug">
                {pending.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-snug">{pending.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => resolve(false)}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 -mt-1 -ml-1 shrink-0"
            aria-label="סגור"
          >
            <X size={17} />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => resolve(false)}
            className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm transition-colors whitespace-nowrap"
          >
            {pending.cancelLabel || 'ביטול'}
          </button>
          <button
            type="button"
            onClick={() => resolve(true)}
            className={`flex-1 min-h-[40px] px-3 rounded-xl font-bold text-xs sm:text-sm text-white transition-colors whitespace-nowrap ${isDanger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-600 hover:bg-brand-700'}`}
          >
            {pending.confirmLabel || 'אישור'}
          </button>
        </div>
      </div>
    </div>
  );
};
