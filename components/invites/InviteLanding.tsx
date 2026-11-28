import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store';
import { validateInviteToken, completeInviteFlow } from '../../services/inviteService';
import { ClubInvite } from '../../types';
import { Waves, Ship, Loader2, ShieldCheck, ArrowLeft, AlertCircle, LogIn, RefreshCw } from 'lucide-react';
import { confirmAction } from '../../store/useConfirmStore';
import { BrandHeaderLink } from '../common/BrandHeaderLink';

export const InviteLanding: React.FC = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, userProfile, clubs, loginWithGoogle, logout, setActiveClub, authInitialized, setPendingInvite } = useAppStore();

  const [invite, setInvite] = useState<ClubInvite | null>(null);
  const [isValidating, setIsValidating] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkToken = async () => {
      if (!token || !authInitialized) return;
      if (!user) {
        setIsValidating(false);
        return;
      }
      setIsValidating(true);
      setError(null);
      try {
        const validInvite = await validateInviteToken(token);
        if (validInvite) {
          setInvite(validInvite);
          setPendingInvite(validInvite);
        } else {
          setError('הלינק אינו תקין, פג תוקף או שבוטל על ידי מנהל.');
          const state = useAppStore.getState();
          if (!state.user?.isAdmin && state.memberships.length === 0 && state.accessGrants.length === 0) {
            await logout();
          }
        }
      } catch {
        setError('חלה שגיאה בבדיקת הקישור.');
      } finally {
        setIsValidating(false);
      }
    };
    if (authInitialized) checkToken();
  }, [token, authInitialized, user?.uid, logout]);

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'החלפת משתמש',
      message: 'האם להתנתק כדי להחליף משתמש?',
      confirmLabel: 'התנתק',
    });
    if (ok) await logout();
  };

  const handleJoin = async () => {
    if (!user || !invite) return;
    setIsProcessing(true);
    setError(null);
    try {
      const isProfileComplete = userProfile?.firstName && userProfile?.lastName && userProfile?.primaryPhone;
      if (isProfileComplete) {
        await completeInviteFlow(user, userProfile, invite);
        setActiveClub(invite.clubId);
        setPendingInvite(null);
        navigate('/registration-status');
      } else {
        navigate(`/profile-setup?invite=${invite.token}`);
      }
    } catch {
      setError('שגיאה בתהליך ההצטרפות. נסה שנית מאוחר יותר.');
    } finally {
      setIsProcessing(false);
    }
  };

  const club = clubs.find((c) => c.id === invite?.clubId);
  const clubName = club?.label || 'המועדון';

  return (
    <div className="min-h-screen bg-[#F4F8FC] flex flex-col">
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-sky-100 px-4 flex items-center">
        <BrandHeaderLink />
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        {!authInitialized || (isValidating && !error) ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="animate-spin text-brand-600" size={40} />
            <h2 className="text-lg font-extrabold text-slate-900">בודק הזמנה...</h2>
          </div>
        ) : error ? (
          <div className="surface-3d p-8 rounded-3xl text-center max-w-md space-y-4">
            <AlertCircle className="w-14 h-14 text-red-500 mx-auto" />
            <h2 className="text-xl font-extrabold text-slate-900">הקישור אינו זמין</h2>
            <p className="text-slate-600 text-sm">{error}</p>
            <button onClick={() => navigate('/')} className="w-full min-h-[48px] btn-3d-primary text-white rounded-2xl font-bold">חזרה לדף הבית</button>
          </div>
        ) : (
          <div className="max-w-md w-full surface-3d rounded-3xl overflow-hidden flex flex-col">
            <div className="p-8 bg-gradient-to-b from-sky-500 to-brand-700 text-white text-center space-y-3">
              <div className="w-16 h-16 bg-white rounded-2xl shadow-lg flex items-center justify-center text-brand-600 mx-auto">
                {clubName.includes('שייט') ? <Ship size={34} /> : <Waves size={34} />}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">הוזמנת ל{clubName}!</h1>
              <p className="text-sky-100 font-medium text-sm">אנחנו מחכים לך במים</p>
            </div>

            <div className="p-6 sm:p-8 flex-1 flex flex-col space-y-6">
              <div className="flex items-start gap-3">
                <div className="bg-sky-50 p-2.5 rounded-xl text-brand-600"><ShieldCheck size={20} /></div>
                <div>
                  <h4 className="font-bold text-slate-900">הצטרפות מאובטחת</h4>
                  <p className="text-xs text-slate-500">הזדהות מהירה עם חשבון Google</p>
                </div>
              </div>

              {!user ? (
                <button onClick={loginWithGoogle} className="w-full min-h-[48px] tile-3d rounded-2xl font-extrabold text-slate-900 flex items-center justify-center gap-3">
                  <LogIn size={20} className="text-brand-600" />
                  <span>התחבר עם Google</span>
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="bg-sky-50/70 p-3.5 rounded-2xl border border-sky-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 overflow-hidden">
                      {user.photoURL && <img src={user.photoURL} alt="משתמש" className="w-10 h-10 rounded-full border-2 border-white shrink-0" />}
                      <div className="overflow-hidden text-right">
                        <p className="text-[11px] text-slate-500 font-bold">מחובר כרגע</p>
                        <p className="font-bold text-slate-900 truncate text-sm">{user.email}</p>
                      </div>
                    </div>
                    <button onClick={handleLogout} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-red-600 rounded-xl" aria-label="החלף משתמש">
                      <RefreshCw size={18} />
                    </button>
                  </div>
                  <button
                    onClick={handleJoin}
                    disabled={isProcessing}
                    className="w-full min-h-[50px] btn-3d-primary text-white rounded-2xl font-extrabold text-lg flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isProcessing ? <Loader2 className="animate-spin" /> : <>אני רוצה להצטרף <ArrowLeft size={20} /></>}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
