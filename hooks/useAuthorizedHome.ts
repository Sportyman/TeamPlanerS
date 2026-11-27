import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';
import { TIER_LABELS_HE } from '../config/rbacPresets';
import { computeUserScopeVisibility } from '../services/auth/clubVisibilityService';
import { confirmAction } from '../store/useConfirmStore';
import { ClubID } from '../types';

export const useAuthorizedHome = () => {
  const navigate = useNavigate();
  const {
    user, userProfile, memberships, accessGrants, clubs,
    authInitialized, isLoadingResources, authError,
    setActiveClub, setAuthError, loginWithGoogle, logout,
  } = useAppStore();

  const visibility = useMemo(() => {
    if (!user) return null;
    return computeUserScopeVisibility({
      userEmail: user.email,
      isSuperAdmin: Boolean(user.isAdmin),
      isOwner: Boolean(user.isOwner),
      memberships,
      accessGrants,
      clubs,
      userProfile,
    });
  }, [user, memberships, accessGrants, clubs, userProfile]);

  const handleSelectClub = (clubId: ClubID) => {
    setAuthError(null);
    setActiveClub(clubId);
    navigate('/app');
  };

  const handleOpenClubManage = (clubId: ClubID) => {
    setAuthError(null);
    setActiveClub(clubId);
    navigate('/app/manage');
  };

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'התנתקות מהמערכת',
      message: 'האם להתנתק מחשבון Google שלך במכשיר זה?',
      confirmLabel: 'התנתק',
      tone: 'danger',
    });
    if (ok) {
      await logout();
    }
  };

  return {
    user,
    userProfile,
    authInitialized,
    isLoadingResources,
    authError,
    setAuthError,
    loginWithGoogle,
    visibility,
    tierLabel: visibility ? TIER_LABELS_HE[visibility.highestTier] : '',
    handleSelectClub,
    handleOpenClubManage,
    handleLogout,
  };
};
