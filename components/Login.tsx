import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useAppStore } from '../store';
import { MarinaWeatherCard } from './weather/MarinaWeatherCard';
import { HomeLoginPanel } from './home/HomeLoginPanel';
import { APP_VERSION } from '../config/version';

export const Login: React.FC = () => {
  const { loginWithGoogle, user, activeClub, authError, setAuthError } = useAppStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [localError, setLocalError] = useState('');
  const [isRedirecting, setIsRedirecting] = useState(false);

  const isAdminLogin = searchParams.get('admin') === 'true';

  useEffect(() => {
    if (!user) return;
    if (isAdminLogin) {
      if (user.isAdmin) {
        navigate('/super-admin', { replace: true });
      } else {
        setLocalError('אינך מורשה לגשת למערכת הניהול הראשי.');
        setIsRedirecting(false);
      }
      return;
    }
    navigate(activeClub ? '/app' : '/', { replace: true });
  }, [user, navigate, isAdminLogin, activeClub]);

  const handleLogin = async () => {
    setIsRedirecting(true);
    setLocalError('');
    setAuthError(null);
    const ok = await loginWithGoogle();
    if (!ok) setIsRedirecting(false);
    return ok;
  };

  if (isRedirecting && !localError && !authError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFCFF] px-4">
        <Loader2 size={44} className="text-brand-600 animate-spin mb-3" />
        <h2 className="text-lg font-extrabold text-slate-900">מתחבר למערכת...</h2>
        <p className="text-slate-500 text-sm mt-1">מאמת הרשאות גישה</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFCFF] flex flex-col justify-between px-4 py-6">
      <div className="max-w-lg w-full mx-auto">
        <button
          type="button"
          onClick={() => { setAuthError(null); navigate('/'); }}
          className="min-h-[44px] px-3 rounded-xl text-sm font-bold text-slate-600 hover:text-brand-700 hover:bg-sky-50 flex items-center gap-2 transition-colors"
        >
          <ArrowRight size={18} />
          <span>חזרה לדף הבית</span>
        </button>
      </div>

      <main className="max-w-lg w-full mx-auto space-y-5 my-auto py-4">
        <MarinaWeatherCard variant="compact" />
        <HomeLoginPanel onGoogleLogin={handleLogin} errorMessage={localError || authError} />
      </main>

      <footer className="text-center text-xs font-semibold text-slate-400" dir="ltr">
        אתגרים · v{APP_VERSION}
      </footer>
    </div>
  );
};
