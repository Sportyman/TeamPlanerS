import React, { useState } from 'react';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'menu';
  onAfterTrigger?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  onAfterTrigger,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [guideMode, setGuideMode] = useState<'IOS' | 'ANDROID' | null>(null);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS && !isAndroid) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAfterTrigger?.();
      return;
    }
    setGuideMode(isIOS ? 'IOS' : 'ANDROID');
  };

  return (
    <>
      {variant === 'menu' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[44px] px-3 py-2.5 rounded-xl font-bold text-sm text-brand-700 bg-sky-50/80 hover:bg-sky-100 flex items-center gap-3 transition-colors text-right"
        >
          <Smartphone size={18} className="text-brand-600 shrink-0" />
          <span>התקנה למסך הבית</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title="התקן אפליקציה למסך הבית"
          aria-label="התקן אפליקציה למסך הבית"
          className="min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap shrink-0"
        >
          <Download size={14} className="shrink-0" />
          <span>התקן אפליקציה</span>
        </button>
      )}

      {guideMode && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="הוראות התקנה למסך הבית"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl border border-sky-100 space-y-4 text-right">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img src="/apple-touch-icon.png" alt="אתגרים" className="w-10 h-10 rounded-xl border border-sky-100 shadow-xs" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">התקנה למסך הבית</h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {guideMode === 'IOS' ? 'iPhone / iPad (Safari)' : 'Android (Chrome)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideMode(null)}
                aria-label="סגור"
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-slate-700 flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            {guideMode === 'IOS' ? (
              <ol className="space-y-2.5 text-sm text-slate-700 font-medium">
                <li className="flex items-center gap-2.5 bg-sky-50/70 rounded-xl p-2.5">
                  <Share size={17} className="text-brand-600 shrink-0" />
                  <span>1. לחצו על כפתור <strong>השיתוף</strong> בסרגל התחתון של Safari.</span>
                </li>
                <li className="flex items-center gap-2.5 bg-sky-50/70 rounded-xl p-2.5">
                  <PlusSquare size={17} className="text-brand-600 shrink-0" />
                  <span>2. גללו ובחרו <strong>הוסף למסך הבית</strong> (Add to Home Screen).</span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-slate-700 font-medium">
                <li className="flex items-center gap-2.5 bg-sky-50/70 rounded-xl p-2.5">
                  <MoreVertical size={17} className="text-brand-600 shrink-0" />
                  <span>1. פתחו את תפריט הדפדפן בפינה העליונה (<strong>⋮</strong>).</span>
                </li>
                <li className="flex items-center gap-2.5 bg-sky-50/70 rounded-xl p-2.5">
                  <PlusSquare size={17} className="text-brand-600 shrink-0" />
                  <span>2. בחרו <strong>התקנת אפליקציה</strong> או <strong>הוספה למסך הבית</strong>.</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => { setGuideMode(null); onAfterTrigger?.(); }}
              className="w-full min-h-[44px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-extrabold"
            >
              הבנתי
            </button>
          </div>
        </div>
      )}
    </>
  );
};
