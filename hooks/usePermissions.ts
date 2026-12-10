import { useCallback, useMemo } from 'react';
import { useAppStore } from '../store';
import { hasAccess, calculateEffectiveAccess } from '../services/auth/permissionsService';
import { isGrantActive, legacyMembershipToTier, resolveEffectiveClubAccess, tierToLegacyAccessLevel } from '../services/auth/rbacService';
import { APP_OWNER_EMAIL } from '../services/auth/userResourceLoader';
import { AccessLevel } from '../types';
import { ManagementTier, PermissionKey } from '../types/rbac';

export const usePermissions = () => {
  const { user, memberships, accessGrants, clubs, protectedAdmins, activeClub } = useAppStore();

  const resolved = useMemo(() => {
    if (!user) {
      return {
        tier: ManagementTier.PARTICIPANT,
        permissions: new Set<PermissionKey>(),
        activeGrants: [],
        activeTemporaryGrants: [],
      };
    }
    const email = user.email?.toLowerCase().trim() || '';
    const isOwner = Boolean(
      user.isOwner ||
      email === APP_OWNER_EMAIL ||
      protectedAdmins.some((a) => a.toLowerCase().trim() === email)
    );
    const activeClubObj = activeClub ? clubs.find((c) => c.id === activeClub) || null : null;

    return resolveEffectiveClubAccess({
      userEmail: email,
      isSuperAdmin: Boolean(user.isAdmin),
      isOwner,
      memberships,
      accessGrants,
      club: activeClubObj,
      activeClubId: activeClub,
    });
  }, [user, memberships, accessGrants, clubs, protectedAdmins, activeClub]);

  const highestTier = useMemo<ManagementTier>(() => {
    if (!user) return ManagementTier.PARTICIPANT;
    let best = resolved.tier;
    accessGrants.forEach((g) => {
      if (isGrantActive(g) && g.tier > best) best = g.tier;
    });
    memberships.forEach((m) => {
      const mTier = legacyMembershipToTier(m);
      if (mTier > best) best = mTier;
    });
    return best;
  }, [user, resolved.tier, accessGrants, memberships]);

  const effectiveLevel = useMemo(() => {
    if (!user) return AccessLevel.NONE;
    const fromTier = tierToLegacyAccessLevel(resolved.tier);
    const legacy = calculateEffectiveAccess(
      user.email,
      Boolean(user.isAdmin),
      memberships,
      activeClub,
      accessGrants,
      clubs,
      Boolean(user.isOwner)
    );
    return Math.max(fromTier, legacy) as AccessLevel;
  }, [user, resolved.tier, memberships, activeClub, accessGrants, clubs]);

  const hasPermission = useCallback(
    (key: PermissionKey): boolean => {
      if (resolved.tier >= ManagementTier.GLOBAL_ADMIN) return true;
      return resolved.permissions.has(key);
    },
    [resolved]
  );

  return {
    level: effectiveLevel,
    tier: resolved.tier,
    highestTier,
    permissions: resolved.permissions,
    activeGrants: resolved.activeGrants,
    activeTemporaryGrants: resolved.activeTemporaryGrants,
    hasPermission,
    isOwner: highestTier === ManagementTier.APP_OWNER,
    isSuperAdmin: effectiveLevel === AccessLevel.SUPER_ADMIN || highestTier >= ManagementTier.GLOBAL_ADMIN,
    isClubAdmin: hasAccess(effectiveLevel, AccessLevel.CLUB_ADMIN) || resolved.tier >= ManagementTier.CLUB_COORDINATOR,
    isStaff: hasAccess(effectiveLevel, AccessLevel.STAFF) || resolved.tier >= ManagementTier.INSTRUCTOR,
    isMember: hasAccess(effectiveLevel, AccessLevel.MEMBER),
    canManageInventory: hasPermission('manage_equipment') || hasAccess(effectiveLevel, AccessLevel.CLUB_ADMIN),
    canManagePeople: hasPermission('manage_people') || hasAccess(effectiveLevel, AccessLevel.CLUB_ADMIN),
    canEditPairings: hasPermission('edit_pairings') || hasAccess(effectiveLevel, AccessLevel.STAFF),
    canAccessDashboard: hasPermission('view_club_board') || hasAccess(effectiveLevel, AccessLevel.STAFF),
    canViewMedical: hasPermission('view_medical'),
    canViewPhones: hasPermission('view_phones'),
    canDelegatePermissions: hasPermission('delegate_permissions'),
  };
};
