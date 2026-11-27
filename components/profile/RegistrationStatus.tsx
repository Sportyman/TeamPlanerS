import React, { useEffect, useState } from 'react';
import { useAppStore } from '../../store';
import { MembershipStatus, getRoleLabel, ClubMembership } from '../../types';
import { Clock, CheckCircle, Waves, Ship, ArrowRight, LogOut, UserCheck, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { subscribeToMembershipStatus } from '../../services/profileService';
import { confirmAction } from '../../store/useConfirmStore';
import { BrandHeaderLink } from '../common/BrandHeaderLink';

export const RegistrationStatus: React.FC = () => {
  const { user, userProfile, memberships, clubs, logout, activeClub } = useAppStore();
  const [liveMembership, setLiveMembership] = useState<ClubMembership | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const target = (activeClub ? memberships.find((m) => m.clubId === activeClub) : null) || memberships[0];
    if (target) {
      setLiveMembership(target);
      setLoading(false);
    } else {
      const timeout = setTimeout(() => setLoading(false), 3000);
      return () => clearTimeout(timeout);
    }
  }, [user, memberships, activeClub]);

  useEffect(() => {
    if (!user || !liveMembership) return;
    return subscribeToMembershipStatus(liveMembership.clubId, user.uid, (data) => {
      setLiveMembership(data);
      setLoading(false);
    });
  }, [user, liveMembership?.clubId]);

  const handleSwitchAccount = async () => {
    const ok = await confirmAction({
      title: 'החלפת חשבון',
      message: 'להתנתק ולהחליף חשבון Google?',
      confirmLabel: 'התנתק',
    });
    if (ok) {
      await logout();
      navigate('/login');
    }
  };

  if (!user || !userProfile || (loading && !liveMembership)) {
    return (
      <div className="min-h-screen bg-[#F4F8FC] flex flex-col">
        <header className="h-14 bg-white/90 border-b border-sky-100 px-4 flex items-center">
          <BrandHeaderLink />
        </header>
        <div className="flex-1 flex flex-col items-center justify-center p-4 gap-3">
          <Loader2 className="animate-spin text-brand-600" size={38} />
          <p className="text-sm font-bold text-slate-600">טוען סטטוס הצטרפות...</p>
        </div>
      </div>
    );
  }

  if (!liveMembership) {
    return (
      <div className="min-h-screen bg-[#F4F8FC] flex flex-col">
        <header className="h-14 bg-white/90 border-b border-sky-100 px-4 flex items-center">
          <BrandHeaderLink />
        </header>
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="surface-3d p-8 rounded-3xl max-w-sm space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">לא נמצאה בקשת הצטרפות</h2>
            <p className="text-slate-600 text-sm">השתמש בלינק הזמנה ממנהל החוג כדי להצטרף.</p>
            <button onClick={() => navigate('/')} className="w-full min-h-[46px] btn-3d-primary text-white rounded-2xl font-bold">חזרה לדף הבית</button>
          </div>
        </div>
      </div>
    );
  }

  const club = clubs.find((c) => c.id === liveMembership.clubId);
  const status = liveMembership.status;

  return (
    <div className="min-h-screen bg-[#F4F8FC] flex flex-col">
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-sky-100 px-4 flex items-center">
        <BrandHeaderLink />
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full surface-3d rounded-3xl overflow-hidden">
          <div className={`p-8 text-center text-white ${status === MembershipStatus.ACTIVE ? 'bg-gradient-to-b from-emerald-500 to-emerald-700' : 'bg-gradient-to-b from-sky-500 to-brand-700'}`}>
            <div className="w-20 h-20 bg-white rounded-2xl shadow-lg flex items-center justify-center mx-auto mb-4">
              {status === MembershipStatus.ACTIVE ? <CheckCircle size={40} className="text-emerald-600" /> : <Clock size={40} className="text-brand-600" />}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mb-1">{status === MembershipStatus.ACTIVE ? 'ברוך הבא!' : 'תודה שנרשמת!'}</h1>
            <p className="text-white/90 text-sm font-medium">שלום {userProfile.firstName}, בקשתך נקלטה במערכת</p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="bg-sky-50/70 rounded-2xl p-4 border border-sky-100 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 tile-3d rounded-xl flex items-center justify-center text-brand-600 shrink-0">
                  {club?.label.includes('שייט') ? <Ship size={22} /> : <Waves size={22} />}
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-slate-900 truncate">{club?.label || 'המועדון'}</h4>
                  <span className="text-xs font-semibold text-slate-500">{getRoleLabel(liveMembership.role || 'MEMBER' as any, userProfile.gender)}</span>
                </div>
              </div>

              <div className={`flex items-center gap-2.5 p-3 rounded-xl font-bold text-sm ${status === MembershipStatus.ACTIVE ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
                {status === MembershipStatus.ACTIVE ? <UserCheck size={18} /> : <Clock size={18} />}
                <span>סטטוס: {status === MembershipStatus.ACTIVE ? 'פעיל ומאושר' : 'ממתין לאישור מנהל'}</span>
              </div>
            </div>

            <p className="text-center text-sm text-slate-600 leading-relaxed">
              {status === MembershipStatus.PENDING
                ? 'בקשתך נשלחה למנהלי החוג. ברגע שתאושר תוכל להיכנס ולצפות בפעילות.'
                : 'החשבון שלך אושר! כעת ניתן להיכנס לפעילות.'}
            </p>

            <div className="flex flex-col gap-3">
              {status === MembershipStatus.ACTIVE ? (
                <button onClick={() => navigate('/app')} className="w-full min-h-[48px] btn-3d-primary text-white rounded-2xl font-bold text-base flex items-center justify-center gap-2">
                  <span>כניסה לפעילות</span> <ArrowRight size={18} />
                </button>
              ) : (
                <div className="text-center bg-slate-100 p-3.5 rounded-2xl text-slate-500 font-bold text-xs">
                  הפעילות תיפתח עבורך לאחר אישור המנהל
                </div>
              )}
              <button onClick={handleSwitchAccount} className="min-h-[44px] text-slate-500 hover:text-red-600 text-xs font-bold flex items-center justify-center gap-2">
                <LogOut size={14} /> התנתקות והחלפת חשבון
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
