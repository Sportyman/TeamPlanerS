import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Shield, User } from 'lucide-react';
import { useAuthorizedHome } from '../hooks/useAuthorizedHome';
import { MarinaWeatherCard } from './weather/MarinaWeatherCard';
import { HomeLoginPanel } from './home/HomeLoginPanel';
import { ScopedClubsSection } from './home/ScopedClubsSection';
import { HomeMenuDrawer } from './home/HomeMenuDrawer';
import { HomeInstallBanner } from './home/HomeInstallBanner';
import { BrandHeaderLink } from './common/BrandHeaderLink';
import { TempScreenshotButton } from './common/TempScreenshotButton';
import { TempLogButton } from './common/TempLogButton';
import { PWAInstallButton } from './common/PWAInstallButton';

interface LandingPageProps {
  onLockSplash?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLockSplash }) => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const {
    user, userProfile, authInitialized, isLoadingResources, authError,
    loginWithGoogle, visibility, tierLabel, handleSelectClub, handleOpenClubManage, handleLogout,
  } = useAuthorizedHome();

  const displayName = userProfile?.firstName
    ? `${userProfile.firstName} ${userProfile.lastName || ''}`.trim()
    : (user?.email?.split('@')[0] || '');

  const isClubsLoading = !authInitialized || Boolean(user && isLoadingResources);

  return (
    <div className="min-h-screen bg-[#F4F8FC] flex flex-col">
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-sky-100 safe-area-top">
        <div className="max-w-6xl mx-auto h-full px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {user && (
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                data-tooltip="פתיחת התפריט הראשי וגישה מהירה לחוגים"
                aria-label="תפריט ראשי"
                className="min-h-[44px] min-w-[44px] -mr-1 rounded-xl text-slate-700 hover:bg-sky-50 flex items-center justify-center shrink-0 transition-colors"
              >
                <Menu size={23} />
              </button>
            )}
            <BrandHeaderLink onBeforeNavigate={() => setMenuOpen(false)} />
            <TempScreenshotButton />
            <TempLogButton />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            {user && visibility?.canAccessSuperAdmin && (
              <button
                type="button"
                onClick={() => navigate('/super-admin')}
                data-tooltip="פתיחת לוח ניהול המערכת, החוגים וההרשאות"
                className="min-h-[44px] px-3 rounded-xl tile-3d text-xs font-bold text-slate-700 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Shield size={16} className="text-brand-600" />
                <span className="hidden sm:inline">ניהול מערכת</span>
              </button>
            )}

            {user && (
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                data-tooltip="פתיחת תפריט המשתמש והחוגים"
                className="min-h-[44px] px-2 rounded-xl flex items-center gap-2 hover:bg-sky-50/70 transition-colors"
                aria-label="פרטי חשבון"
              >
                <span className="hidden sm:inline text-xs font-bold text-slate-700 truncate max-w-[140px]">
                  {displayName}
                </span>
                {user.photoURL ? (
                  <img src={user.photoURL} alt={displayName} className="w-8 h-8 rounded-full border border-sky-200" />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-sky-100 text-brand-700 flex items-center justify-center">
                    <User size={16} />
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6">
        <MarinaWeatherCard variant="compact" />

        {isClubsLoading ? (
          <ScopedClubsSection
            authorizedClubs={[]}
            pendingMemberships={[]}
            isLoading
            onSelectClub={handleSelectClub}
            onOpenManage={handleOpenClubManage}
            onOpenStatus={() => navigate('/registration-status')}
          />
        ) : !user ? (
          <div className="max-w-lg mx-auto pt-2">
            <HomeLoginPanel onGoogleLogin={loginWithGoogle} errorMessage={authError} />
          </div>
        ) : (
          <div className="space-y-5">
            <div className="px-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                שלום, {userProfile?.firstName || displayName}
              </h1>
              {tierLabel && (
                <p className="text-sm font-semibold text-slate-500 mt-0.5">{tierLabel}</p>
              )}
            </div>

            <ScopedClubsSection
              authorizedClubs={visibility?.authorizedClubs || []}
              pendingMemberships={visibility?.pendingMemberships || []}
              onSelectClub={handleSelectClub}
              onOpenManage={handleOpenClubManage}
              onOpenStatus={() => navigate('/registration-status')}
            />
          </div>
        )}

        <HomeInstallBanner />
      </main>

      <footer className="py-5 text-center text-xs font-semibold text-slate-400">
        עמותת אתגרים
      </footer>

      {user && (
        <HomeMenuDrawer
          isOpen={menuOpen}
          onClose={() => setMenuOpen(false)}
          displayName={displayName}
          tierLabel={tierLabel}
          authorizedClubs={visibility?.authorizedClubs || []}
          canAccessSuperAdmin={Boolean(visibility?.canAccessSuperAdmin)}
          hasSystemAccess={Boolean(
            visibility?.canAccessSuperAdmin || (visibility?.authorizedClubs.length || 0) > 0
          )}
          onSelectClub={handleSelectClub}
          onLockSplash={onLockSplash}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
};
