import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Lock, LogOut, Shield, UserCheck, Waves, X } from 'lucide-react';
import { ScopedClubEntry } from '../../services/auth/clubVisibilityService';
import { BrandHeaderLink } from '../common/BrandHeaderLink';
import { PWAInstallButton } from '../common/PWAInstallButton';

interface HomeMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  displayName: string;
  tierLabel: string;
  authorizedClubs: ScopedClubEntry[];
  canAccessSuperAdmin: boolean;
  hasSystemAccess: boolean;
  onSelectClub: (clubId: string) => void;
  onLockSplash?: () => void;
  onLogout: () => void;
}

export const HomeMenuDrawer: React.FC<HomeMenuDrawerProps> = ({
  isOpen, onClose, displayName, tierLabel, authorizedClubs,
  canAccessSuperAdmin, hasSystemAccess, onSelectClub, onLockSplash, onLogout,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-start" role="dialog" aria-modal="true" aria-label="תפריט ראשי">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative z-10 w-80 max-w-[85vw] h-full bg-white shadow-2xl border-l border-sky-100 flex flex-col safe-area-top safe-area-bottom">
        <div className="px-4 py-3.5 border-b border-sky-100 flex items-center justify-between gap-2 bg-[#F4F8FC]">
          <BrandHeaderLink subtitle={tierLabel || displayName} onBeforeNavigate={onClose} />
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור תפריט"
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:bg-white flex items-center justify-center shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {authorizedClubs.length > 0 && (
            <div className="pb-2 mb-2 border-b border-slate-100">
              <div className="px-3 py-1.5 text-xs font-bold text-slate-400">מעבר מהיר לפעילות</div>
              {authorizedClubs.map((entry) => (
                <button
                  key={entry.club.id}
                  type="button"
                  onClick={() => { onClose(); onSelectClub(entry.club.id); }}
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-xl text-right font-bold text-sm text-slate-700 hover:bg-sky-50 hover:text-brand-700 flex items-center gap-3 transition-colors"
                >
                  <Waves size={18} className="text-brand-600 shrink-0" />
                  <span className="truncate">{entry.club.label}</span>
                </button>
              ))}
            </div>
          )}

          {hasSystemAccess && (
            <Link
              to="/profile-setup?edit=true"
              onClick={onClose}
              className="w-full min-h-[44px] px-3 py-2.5 rounded-xl font-bold text-sm text-slate-700 hover:bg-sky-50 hover:text-brand-700 flex items-center gap-3 transition-colors"
            >
              <UserCheck size={18} className="text-slate-400 shrink-0" />
              <span>פרופיל והגדרות אישיות</span>
            </Link>
          )}

          {canAccessSuperAdmin && (
            <Link
              to="/super-admin"
              onClick={onClose}
              className="w-full min-h-[44px] px-3 py-2.5 rounded-xl font-bold text-sm text-slate-700 hover:bg-sky-50 hover:text-brand-700 flex items-center gap-3 transition-colors"
            >
              <Shield size={18} className="text-brand-600 shrink-0" />
              <span>ניהול מערכת ראשי</span>
            </Link>
          )}

          {onLockSplash && (
            <button
              type="button"
              onClick={() => { onClose(); onLockSplash(); }}
              className="w-full min-h-[44px] px-3 py-2.5 rounded-xl font-bold text-sm text-slate-700 hover:bg-sky-50 hover:text-brand-700 flex items-center gap-3 transition-colors"
            >
              <Lock size={18} className="text-slate-400 shrink-0" />
              <span>מסך פתיחה</span>
            </button>
          )}

          {hasSystemAccess && (
            <Link
              to="/app/whatsapp/pairing"
              onClick={onClose}
              className="w-full min-h-[44px] px-3 py-2.5 rounded-xl font-bold text-sm text-slate-700 hover:bg-sky-50 hover:text-brand-700 flex items-center gap-3 transition-colors"
            >
              <Compass size={18} className="text-slate-400 shrink-0" />
              <span>שיוך קבוצות וואטסאפ</span>
            </Link>
          )}
          <PWAInstallButton variant="menu" onAfterTrigger={onClose} />
        </nav>

        <div className="p-3 border-t border-sky-100 bg-[#F4F8FC]">
          <button
            type="button"
            onClick={() => { onClose(); onLogout(); }}
            className="w-full min-h-[44px] px-3 rounded-xl text-red-600 hover:bg-red-50 font-bold text-sm flex items-center gap-3 transition-colors"
          >
            <LogOut size={18} />
            <span>התנתקות</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
