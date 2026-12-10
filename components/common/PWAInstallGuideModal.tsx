import React from 'react';
import { Download, MonitorDown, MoreVertical, PlusSquare, Share, X } from 'lucide-react';
import { InstallPlatform } from '../../hooks/usePWAInstall';

interface PWAInstallGuideModalProps {
  platform: InstallPlatform | null;
  onClose: () => void;
}

const platformSubtitle: Record<InstallPlatform, string> = {
  IOS: 'iPhone / iPad (Safari)',
  ANDROID: 'Android (Chrome)',
  DESKTOP: 'דפדפן מחשב (Chrome / Edge)',
};

export const PWAInstallGuideModal: React.FC<PWAInstallGuideModalProps> = ({ platform, onClose }) => {
  if (!platform) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="הוראות התקנה למסך הבית"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl border border-sky-100 space-y-4 text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src="/apple-touch-icon.png"
              alt="אתגרים"
              className="w-10 h-10 rounded-xl border border-sky-100 shadow-xs"
            />
            <div>
              <h3 className="text-base font-extrabold text-slate-900">התקנה למסך הבית</h3>
              <p className="text-xs font-semibold text-slate-500">{platformSubtitle[platform]}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-slate-700 flex items-center justify-center"
          >
            <X size={18} />
          </button>
        </div>

        {platform === 'IOS' && (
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
        )}

        {platform === 'ANDROID' && (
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

        {platform === 'DESKTOP' && (
          <ol className="space-y-2.5 text-sm text-slate-700 font-medium">
            <li className="flex items-center gap-2.5 bg-sky-50/70 rounded-xl p-2.5">
              <MonitorDown size={17} className="text-brand-600 shrink-0" />
              <span>1. לחצו על סמל <strong>ההתקנה</strong> בקצה שורת הכתובת (או בתפריט הדפדפן).</span>
            </li>
            <li className="flex items-center gap-2.5 bg-sky-50/70 rounded-xl p-2.5">
              <Download size={17} className="text-brand-600 shrink-0" />
              <span>2. בחרו <strong>התקנת אפליקציה</strong> לגישה מהירה ישירות משולחן העבודה.</span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-extrabold"
        >
          הבנתי
        </button>
      </div>
    </div>
  );
};
