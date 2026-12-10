import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { InstallPlatform, usePWAInstall } from '../../hooks/usePWAInstall';
import { PWAInstallGuideModal } from '../common/PWAInstallGuideModal';

const DISMISS_KEY = 'teamplaner_install_banner_dismissed';

export const HomeInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [guidePlatform, setGuidePlatform] = useState<InstallPlatform | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (isInstalled || dismissed) return null;

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuidePlatform(platform);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  };

  return (
    <>
      <section
        aria-label="התקנת המערכת למסך הבית"
        className="rounded-2xl border border-sky-200/90 bg-white/95 shadow-xs p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-right"
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/apple-touch-icon.png"
              alt="אתגרים"
              className="w-9 h-9 rounded-xl object-cover"
            />
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5 text-slate-900">
              <Smartphone size={14} className="text-brand-600 shrink-0" />
              <h2 className="text-sm font-extrabold">התקינו את האפליקציה למסך הבית</h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              מומלץ להתקין לתפעול מהיר ונוח יותר — פתיחה ישירה בלחיצה ועבודה במסך מלא.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={handleInstallClick}
            className="min-h-[40px] px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap"
          >
            <Download size={14} className="shrink-0" />
            <span>{isInstallable ? 'התקן עכשיו' : 'התקנה מהירה'}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="הסתר המלצת התקנה"
            title="הסתר"
            className="min-h-[40px] min-w-[36px] rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </section>

      <PWAInstallGuideModal platform={guidePlatform} onClose={() => setGuidePlatform(null)} />
    </>
  );
};
