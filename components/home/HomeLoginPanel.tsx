import React, { useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';

interface HomeLoginPanelProps {
  onGoogleLogin: () => Promise<boolean>;
  errorMessage?: string | null;
}

export const HomeLoginPanel: React.FC<HomeLoginPanelProps> = ({ onGoogleLogin, errorMessage }) => {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    try {
      const ok = await onGoogleLogin();
      if (!ok) setBusy(false);
    } catch {
      setBusy(false);
    }
  };

  return (
    <section className="w-full surface-3d rounded-3xl p-6 sm:p-8 space-y-6 text-center">
      <div className="flex flex-col items-center space-y-2.5">
        <img
          src="/assets/etgarim-logo.png"
          alt="עמותת אתגרים"
          className="w-24 h-24 object-contain select-none"
        />
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          כניסה למערכת הפעילות
        </h1>
        <p className="text-sm text-slate-600 max-w-sm">
          התחבר עם חשבון Google כדי לצפות בחוגים ובפעילויות המורשות עבורך
        </p>
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold text-right">
          <ShieldAlert size={18} className="shrink-0 mt-0.5 text-amber-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="w-full min-h-[50px] px-5 rounded-2xl bg-gradient-to-b from-slate-800 to-slate-950 border border-slate-900 border-b-[4px] border-b-black text-white font-bold text-base flex items-center justify-center gap-3 shadow-[0_10px_22px_-10px_rgba(15,23,42,0.5)] transition-transform active:translate-y-[2px] disabled:opacity-60 whitespace-nowrap"
      >
        {busy ? (
          <Loader2 size={20} className="animate-spin" />
        ) : (
          <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
            <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.49h4.84c-.21 1.12-.84 2.07-1.79 2.7l2.85 2.2c1.67-1.53 2.63-3.79 2.63-6.46z" fill="#4285F4" />
              <path d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.85-2.2c-.79.53-1.8.85-3.11.85-2.39 0-4.41-1.61-5.14-3.77L1.01 13.5C2.49 16.44 5.51 18 9 18z" fill="#34A853" />
              <path d="M3.86 10.74c-.19-.56-.3-1.15-.3-1.74s.11-1.18.3-1.74l-2.85-2.2c-.62 1.25-.98 2.67-.98 4.16s.36 2.91.98 4.16l2.85-2.24z" fill="#FBBC05" />
              <path d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.47.89 11.43 0 9 0 5.51 0 2.49 1.56 1.01 4.5L3.86 6.74c.73-2.16 2.75-3.77 5.14-3.77z" fill="#EA4335" />
            </svg>
          </span>
        )}
        <span>{busy ? 'מתחבר...' : 'המשך עם Google'}</span>
      </button>
    </section>
  );
};
