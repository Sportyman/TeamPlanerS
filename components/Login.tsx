import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAppStore } from '../store';
import { MarinaWeatherCard } from './weather/MarinaWeatherCard';
import { HomeLoginPanel } from './home/HomeLoginPanel';
import { BrandHeaderLink } from './common/BrandHeaderLink';
import { TempLogButton } from './common/TempLogButton';

export const Login: React.FC = () => {
  const { loginWithGoogle, user, activeClub, authError, setAuthError } = useAppStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [localError, setLocalError] = useState('');

  const isAdminLogin = searchParams.get('admin') === 'true';

  useEffect(() => {
    if (!user) return;
    if (isAdminLogin) {
      if (user.isAdmin) {
        navigate('/super-admin', { replace: true });
      } else {
        setLocalError('אינך מורשה לגשת למערכת הניהול הראשי.');
      }
      return;
    }
    navigate(activeClub ? '/app' : '/', { replace: true });
  }, [user, navigate, isAdminLogin, activeClub]);

  const handleLogin = async () => {
    setLocalError('');
    setAuthError(null);
    return loginWithGoogle();
  };

  return (
    <div className="min-h-screen bg-[#F4F8FC] flex flex-col">
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-sky-100 safe-area-top">
        <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandHeaderLink onBeforeNavigate={() => setAuthError(null)} />
            <TempLogButton />
          </div>
          <button
            type="button"
            onClick={() => { setAuthError(null); navigate('/'); }}
            className="min-h-[44px] px-3 rounded-xl text-sm font-bold text-slate-600 hover:text-brand-700 hover:bg-sky-50 flex items-center gap-1.5"
          >
            <ArrowRight size={17} />
            <span>דף הבית</span>
          </button>
        </div>
      </header>

      <main className="max-w-lg w-full mx-auto px-4 space-y-5 my-auto py-8">
        <MarinaWeatherCard variant="compact" />
        <HomeLoginPanel onGoogleLogin={handleLogin} errorMessage={localError || authError} />
      </main>

      <footer className="py-5 text-center text-xs font-semibold text-slate-400">
        עמותת אתגרים
      </footer>
    </div>
  );
};
