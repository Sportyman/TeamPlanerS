import { AccessLevel, Club, ClubMembership, MembershipStatus, Role } from '../../types';
import {
  AccessGrant, AccessScope, EffectiveAccessResult, ManagementTier, PermissionKey,
} from '../../types/rbac';
import { NON_DELEGABLE_PERMISSIONS, TIER_DEFAULT_PERMISSIONS } from '../../config/rbacPresets';

export const isGrantActive = (grant: AccessGrant, nowMs: number = Date.now()): boolean => {
  if (!grant.isActive) return false;
  if (!grant.expiresAt) return true;
  const expMs = Date.parse(grant.expiresAt);
  return Number.isFinite(expMs) && expMs > nowMs;
};

export const doesScopeCoverClub = (scope: AccessScope, club?: Pick<Club, 'id' | 'regionId' | 'domainId'> | null, clubId?: string | null): boolean => {
  if (scope.type === 'GLOBAL') return true;
  if (scope.type === 'CLUB') return Boolean(clubId && scope.clubId === clubId);
  if (!club) return false;
  if (scope.type === 'REGION') return Boolean(scope.regionId && club.regionId === scope.regionId);
  if (scope.type === 'DOMAIN') {
    const domainMatch = Boolean(scope.domainId && club.domainId === scope.domainId);
    const regionMatch = !scope.regionId || club.regionId === scope.regionId;
    return domainMatch && regionMatch;
  }
  return false;
};

export const computePermissionsFromGrant = (grant: AccessGrant): Set<PermissionKey> => {
  const base = new Set<PermissionKey>(TIER_DEFAULT_PERMISSIONS[grant.tier] || []);
  (grant.customAllow || []).forEach((p) => {
    if (grant.expiresAt && NON_DELEGABLE_PERMISSIONS.has(p)) return;
    base.add(p);
  });
  (grant.customDeny || []).forEach((p) => base.delete(p));
  return base;
};

export const tierToLegacyAccessLevel = (tier: ManagementTier): AccessLevel => {
  if (tier >= ManagementTier.GLOBAL_ADMIN) return AccessLevel.SUPER_ADMIN;
  if (tier >= ManagementTier.CLUB_COORDINATOR) return AccessLevel.CLUB_ADMIN;
  if (tier >= ManagementTier.INSTRUCTOR) return AccessLevel.STAFF;
  return AccessLevel.NONE;
};

export const legacyMembershipToTier = (m: ClubMembership): ManagementTier => {
  if (m.status !== MembershipStatus.ACTIVE) return ManagementTier.PARTICIPANT;
  if (m.accessLevel === AccessLevel.SUPER_ADMIN) return ManagementTier.GLOBAL_ADMIN;
  if (m.accessLevel === AccessLevel.CLUB_ADMIN) return ManagementTier.CLUB_COORDINATOR;
  if (m.accessLevel === AccessLevel.STAFF) {
    return m.role === Role.INSTRUCTOR ? ManagementTier.INSTRUCTOR : ManagementTier.PARTICIPANT;
  }
  return ManagementTier.PARTICIPANT;
};

export const resolveEffectiveClubAccess = (params: {
  userEmail?: string | null;
  isSuperAdmin: boolean;
  isOwner?: boolean;
  memberships: ClubMembership[];
  accessGrants?: AccessGrant[];
  club?: Club | null;
  activeClubId: string | null;
  nowMs?: number;
}): EffectiveAccessResult => {
  const { isSuperAdmin, isOwner, memberships, accessGrants = [], club, activeClubId, nowMs = Date.now() } = params;
  if (isSuperAdmin) {
    const tier = isOwner ? ManagementTier.APP_OWNER : ManagementTier.GLOBAL_ADMIN;
    return {
      tier,
      permissions: new Set(TIER_DEFAULT_PERMISSIONS[tier]),
      activeGrants: [],
      activeTemporaryGrants: [],
    };
  }

  const validGrants = accessGrants.filter(
    (g) => isGrantActive(g, nowMs) && doesScopeCoverClub(g.scope, club, activeClubId)
  );
  let highestTier = ManagementTier.PARTICIPANT;
  const permissions = new Set<PermissionKey>();

  validGrants.forEach((g) => {
    if (g.tier > highestTier) highestTier = g.tier;
    computePermissionsFromGrant(g).forEach((p) => permissions.add(p));
  });

  if (activeClubId) {
    const ms = memberships.find((m) => m.clubId === activeClubId && m.status === MembershipStatus.ACTIVE);
    if (ms) {
      const legacyTier = legacyMembershipToTier(ms);
      if (legacyTier > highestTier) highestTier = legacyTier;
      (TIER_DEFAULT_PERMISSIONS[legacyTier] || []).forEach((p) => permissions.add(p));
      if (ms.accessLevel === AccessLevel.STAFF && ms.role !== Role.INSTRUCTOR && permissions.size === 0) {
        permissions.add('view_club_board');
        permissions.add('manage_attendance');
        permissions.add('edit_pairings');
        permissions.add('share_pairings');
        permissions.add('view_polls');
      }
    }
  }

  return {
    tier: highestTier,
    permissions,
    activeGrants: validGrants,
    activeTemporaryGrants: validGrants.filter((g) => Boolean(g.expiresAt)),
  };
};

export const canAssignGrant = (params: {
  grantorTier: ManagementTier;
  grantorPermissions: Set<PermissionKey>;
  targetTier: ManagementTier;
  requestedPermissions: PermissionKey[];
  isTemporary: boolean;
}): { allowed: boolean; reason?: string } => {
  const { grantorTier, grantorPermissions, targetTier, requestedPermissions, isTemporary } = params;
  if (!grantorPermissions.has('delegate_permissions') && grantorTier < ManagementTier.GLOBAL_ADMIN) {
    return { allowed: false, reason: 'אין לך הרשאה להעניק סמכויות למשתמשים אחרים.' };
  }
  if (grantorTier < ManagementTier.APP_OWNER && targetTier >= grantorTier) {
    return { allowed: false, reason: 'לא ניתן להעניק דרגה שווה או גבוהה מדרגתך.' };
  }
  for (const perm of requestedPermissions) {
    if (isTemporary && NON_DELEGABLE_PERMISSIONS.has(perm)) {
      return { allowed: false, reason: 'הרשאות תשתית או הקמת ארגון אינן ניתנות להאצלה זמנית.' };
    }
    if (!grantorPermissions.has(perm) && grantorTier < ManagementTier.APP_OWNER) {
      return { allowed: false, reason: 'לא ניתן להעניק הרשאה שאינה ברשותך.' };
    }
  }
  return { allowed: true };
};
