import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppStore } from '../../store';
import { usePermissions } from '../../hooks/usePermissions';
import { computeUserScopeVisibility } from '../../services/auth/clubVisibilityService';
import { AccessLevel, MembershipStatus } from '../../types';
import { LoadingScreen } from '../layout/LoadingScreen';

interface AuthGuardProps {
  children: React.ReactNode;
  requiredLevel?: AccessLevel;
  requireProfile?: boolean;
}

export const AuthGuard: React.FC<AuthGuardProps> = ({
  children,
  requiredLevel = AccessLevel.STAFF,
  requireProfile = true,
}) => {
  const {
    user, userProfile, activeClub, memberships, accessGrants, clubs,
    _hasHydrated, authInitialized, isLoadingResources, setActiveClub,
  } = useAppStore();
  const { level, isSuperAdmin } = usePermissions();
  const location = useLocation();

  const visibility = React.useMemo(() => {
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

  useEffect(() => {
    if (
      user &&
      !isLoadingResources &&
      !activeClub &&
      requiredLevel >= AccessLevel.STAFF &&
      requiredLevel < AccessLevel.SUPER_ADMIN &&
      visibility &&
      visibility.authorizedClubs.length === 1
    ) {
      setActiveClub(visibility.authorizedClubs[0].club.id);
    }
  }, [user, isLoadingResources, activeClub, requiredLevel, visibility, setActiveClub]);

  if (!_hasHydrated || !authInitialized || isLoadingResources) {
    return <LoadingScreen message="טוען הרשאות..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (isSuperAdmin) {
    if (requireProfile && !userProfile && location.pathname !== '/profile-setup') {
      return <Navigate to="/profile-setup" replace />;
    }
    return <>{children}</>;
  }

  if (requireProfile && !userProfile && location.pathname !== '/profile-setup') {
    return <Navigate to="/profile-setup" replace />;
  }

  const currentMembership = activeClub ? memberships.find((ms) => ms.clubId === activeClub) : memberships[0];
  const isPending = currentMembership?.status === MembershipStatus.PENDING;

  if (isPending && level < requiredLevel && location.pathname !== '/registration-status') {
    return <Navigate to="/registration-status" replace />;
  }

  if (!activeClub && requiredLevel >= AccessLevel.STAFF && requiredLevel < AccessLevel.SUPER_ADMIN && visibility?.authorizedClubs.length === 1) {
    return <LoadingScreen message="טוען חוג..." />;
  }

  if (level < requiredLevel) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
