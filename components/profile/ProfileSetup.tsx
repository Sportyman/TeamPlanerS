import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store';
import { saveUserProfile } from '../../services/profileService';
import { validateInviteToken, completeInviteFlow } from '../../services/inviteService';
import { UserProfile, Gender } from '../../types';
import { Save, LogOut, UserCircle2, Calendar } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usePermissions } from '../../hooks/usePermissions';
import { getClubCapabilities } from '../../services/clubCapabilitiesService';
import { ProfileFormFields } from './ProfileFormFields';
import { confirmAction } from '../../store/useConfirmStore';
import { BrandHeaderLink } from '../common/BrandHeaderLink';

export const ProfileSetup: React.FC = () => {
  const { user, userProfile, memberships, accessGrants, clubs, clubSettings, activeClub, setUserProfile, logout, refreshMemberships, pendingInvite, setPendingInvite, setActiveClub } = useAppStore();
  const { isSuperAdmin } = usePermissions();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const targetClubId = pendingInvite?.clubId || searchParams.get('clubId') || activeClub;
  const targetClub = targetClubId ? (clubs.find((c) => c.id === targetClubId) || { id: targetClubId, label: '' }) : null;
  const targetDefs = targetClubId ? clubSettings[targetClubId]?.boatDefinitions : undefined;
  const hasAnySailingMembership = !pendingInvite && memberships.some((m) => {
    const c = clubs.find((cl) => cl.id === m.clubId) || { id: m.clubId, label: '' };
    return getClubCapabilities(c, clubSettings[m.clubId]?.boatDefinitions).usesSkippers;
  });
  const showSkipperField = Boolean(
    getClubCapabilities(targetClub, targetDefs).usesSkippers || hasAnySailingMembership || isSuperAdmin
  );

  const [firstName, setFirstName] = useState(userProfile?.firstName || '');
  const [lastName, setLastName] = useState(userProfile?.lastName || '');
  const [contactEmail, setContactEmail] = useState(userProfile?.contactEmail || user?.email || '');
  const [gender, setGender] = useState<Gender>(userProfile?.gender || Gender.MALE);
  const [birthDate, setBirthDate] = useState(userProfile?.birthDate || '');
  const [primaryPhone, setPrimaryPhone] = useState(userProfile?.primaryPhone || '');
  const [medicalNotes, setMedicalNotes] = useState(userProfile?.medicalNotes || '');
  const [isSkipper, setIsSkipper] = useState(userProfile?.isSkipper || false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setFirstName(userProfile.firstName || '');
      setLastName(userProfile.lastName || '');
      setContactEmail(userProfile.contactEmail || user?.email || '');
      setGender(userProfile.gender || Gender.MALE);
      setBirthDate(userProfile.birthDate || '');
      setPrimaryPhone(userProfile.primaryPhone || '');
      setMedicalNotes(userProfile.medicalNotes || '');
      setIsSkipper(Boolean(userProfile.isSkipper));
      if (userProfile.firstName && userProfile.lastName && !pendingInvite && searchParams.get('edit') !== 'true') {
        navigate(isSuperAdmin || memberships.some((m) => m.status === 'ACTIVE') ? '/app' : '/', { replace: true });
      }
    }
  }, [userProfile, pendingInvite, searchParams, isSuperAdmin, memberships, navigate, user]);

  useEffect(() => {
    const restoreInvite = async () => {
      const inviteToken = searchParams.get('invite');
      if (inviteToken && !pendingInvite) {
        const invite = await validateInviteToken(inviteToken);
        if (invite) setPendingInvite(invite);
      }
    };
    restoreInvite();
  }, [searchParams, pendingInvite]);

  const inviteParam = searchParams.get('invite');
  const hasPermissionOrInvite = Boolean(
    isSuperAdmin || memberships.length > 0 || accessGrants.length > 0 || pendingInvite || inviteParam
  );

  useEffect(() => {
    if (user && !hasPermissionOrInvite) {
      navigate('/', { replace: true });
    }
  }, [user, hasPermissionOrInvite, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !hasPermissionOrInvite) return;
    setLoading(true);
    setError(null);

    const newProfile: UserProfile = {
      uid: user.uid,
      email: user.email,
      contactEmail,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      photoURL: user.photoURL,
      gender,
      birthDate,
      primaryPhone,
      emergencyContacts: userProfile?.emergencyContacts || [],
      medicalNotes,
      certifications: userProfile?.certifications || [],
      isSkipper,
      joinedSystemDate: userProfile?.joinedSystemDate || new Date().toISOString(),
    };

    try {
      await saveUserProfile(newProfile);
      setUserProfile(newProfile);
      if (pendingInvite) {
        await completeInviteFlow(user, newProfile, pendingInvite);
        setActiveClub(pendingInvite.clubId);
        setPendingInvite(null);
      }
      await refreshMemberships();
      if (isSuperAdmin) navigate('/app');
      else if (pendingInvite || memberships.length > 0) navigate('/registration-status');
      else navigate('/');
    } catch {
      setError('שגיאה בשמירה. נסה שנית.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    const ok = await confirmAction({
      title: 'החלפת משתמש',
      message: 'האם להתנתק ולהחליף משתמש?',
      confirmLabel: 'החלף משתמש',
    });
    if (ok) {
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FC] flex flex-col">
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-sky-100 px-4 flex items-center justify-between">
        <BrandHeaderLink />
        <button onClick={handleSwitchAccount} className="min-h-[44px] px-3 rounded-xl text-xs font-bold text-slate-600 hover:text-red-600 flex items-center gap-1.5">
          <LogOut size={14} /> <span>החלף משתמש</span>
        </button>
      </header>

      <div className="flex-1 flex flex-col items-center py-6 px-4">
        <div className="max-w-2xl w-full surface-3d rounded-3xl overflow-hidden">
          <div className="p-6 sm:p-8 bg-gradient-to-b from-sky-500 to-brand-700 text-white relative">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 bg-white/20 rounded-xl flex items-center justify-center"><UserCircle2 size={26} /></div>
              <div>
                <h1 className="text-2xl font-extrabold">פרופיל אישי</h1>
                <p className="text-sky-100 text-sm font-medium">אנא מלא את פרטיך להשלמת הרישום</p>
              </div>
            </div>
            {user?.photoURL && <img src={user.photoURL} className="w-16 h-16 rounded-2xl border-4 border-white absolute -bottom-8 left-6 shadow-lg" alt="פרופיל" />}
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 pt-12 space-y-5">
            <ProfileFormFields
              firstName={firstName} setFirstName={setFirstName}
              lastName={lastName} setLastName={setLastName}
              contactEmail={contactEmail} setContactEmail={setContactEmail}
              gender={gender} setGender={setGender}
              primaryPhone={primaryPhone} setPrimaryPhone={setPrimaryPhone}
              isSkipper={isSkipper} setIsSkipper={setIsSkipper}
              showSkipperField={showSkipperField}
            />

            <div className="text-right">
              <label className="block text-sm font-bold text-slate-700 mb-1 text-right">תאריך לידה <Calendar size={16} className="inline mr-1" /></label>
              <input required type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="w-full border border-sky-200 rounded-xl p-3 outline-none text-right focus:border-brand-500 bg-white" />
            </div>

            <div className="text-right">
              <label className="block text-sm font-bold text-slate-700 mb-1 text-right">הערות רפואיות</label>
              <textarea value={medicalNotes} onChange={(e) => setMedicalNotes(e.target.value)} className="w-full border border-sky-200 rounded-xl p-3 outline-none text-right focus:border-brand-500 h-24 bg-white" placeholder="רגישויות, מוגבלויות או כל דבר שחשוב שצוות האימון ידע..." />
            </div>

            {error && <div className="text-red-600 text-sm font-bold text-center">{error}</div>}

            <button type="submit" disabled={loading} className="w-full min-h-[48px] btn-3d-primary text-white font-extrabold rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50">
              {loading ? 'שומר...' : <><Save size={20} /> שמור וסיים</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
