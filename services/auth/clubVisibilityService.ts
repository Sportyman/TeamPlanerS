import { AccessLevel, Club, ClubMembership, MembershipStatus, UserProfile, getRoleLabel, Gender } from '../../types';
import { AccessGrant, ManagementTier } from '../../types/rbac';
import { TIER_LABELS_HE } from '../../config/rbacPresets';
import { isGrantActive, resolveEffectiveClubAccess, tierToLegacyAccessLevel } from './rbacService';

export interface ScopedClubEntry {
  club: Club;
  tier: ManagementTier;
  legacyLevel: AccessLevel;
  roleLabel: string;
  isTemporary: boolean;
  earliestExpiry?: string;
  scopeSummary?: string;
}

export interface PendingMembershipEntry {
  membership: ClubMembership;
  club: Club;
  roleLabel: string;
}

export interface UserScopeVisibility {
  highestTier: ManagementTier;
  authorizedClubs: ScopedClubEntry[];
  pendingMemberships: PendingMembershipEntry[];
  canAccessSuperAdmin: boolean;
}

const describeScopeHe = (grant: AccessGrant): string => {
  if (grant.scope.type === 'GLOBAL') return 'הרשאה ארגונית מלאה';
  if (grant.scope.type === 'REGION') return grant.scope.regionId ? `אזור ${grant.scope.regionId}` : 'ניהול אזורי';
  if (grant.scope.type === 'DOMAIN') return grant.scope.domainId ? `תחום ${grant.scope.domainId}` : 'ניהול תחום';
  return 'חוג מקומי';
};

export const computeUserScopeVisibility = (params: {
  userEmail?: string | null;
  isSuperAdmin: boolean;
  isOwner?: boolean;
  memberships: ClubMembership[];
  accessGrants: AccessGrant[];
  clubs: Club[];
  userProfile?: UserProfile | null;
  nowMs?: number;
}): UserScopeVisibility => {
  const { userEmail, isSuperAdmin, isOwner, memberships, accessGrants, clubs, userProfile, nowMs = Date.now() } = params;
  const activeGrants = accessGrants.filter((g) => isGrantActive(g, nowMs));
  const gender = userProfile?.gender || Gender.MALE;

  let highestTier = isOwner ? ManagementTier.APP_OWNER : isSuperAdmin ? ManagementTier.GLOBAL_ADMIN : ManagementTier.PARTICIPANT;
  activeGrants.forEach((g) => {
    if (g.tier > highestTier) highestTier = g.tier;
  });

  const authorizedClubs: ScopedClubEntry[] = [];
  const pendingMemberships: PendingMembershipEntry[] = [];

  clubs.forEach((club) => {
    const resolved = resolveEffectiveClubAccess({
      userEmail,
      isSuperAdmin,
      isOwner,
      memberships,
      accessGrants: activeGrants,
      club,
      activeClubId: club.id,
      nowMs,
    });
    const legacyLevel = tierToLegacyAccessLevel(resolved.tier);
    const ms = memberships.find((m) => m.clubId === club.id);

    if (resolved.tier >= ManagementTier.INSTRUCTOR || legacyLevel >= AccessLevel.STAFF) {
      if (resolved.tier > highestTier) highestTier = resolved.tier;
      const topGrant = resolved.activeGrants.sort((a, b) => b.tier - a.tier)[0];
      const tempExpiries = resolved.activeTemporaryGrants.map((g) => g.expiresAt).filter(Boolean) as string[];
      const earliestExpiry = tempExpiries.sort()[0];
      const roleLabel = resolved.tier >= ManagementTier.INSTRUCTOR
        ? TIER_LABELS_HE[resolved.tier]
        : (ms ? getRoleLabel(ms.role, gender) : 'צוות חוג');

      authorizedClubs.push({
        club,
        tier: resolved.tier,
        legacyLevel,
        roleLabel,
        isTemporary: resolved.activeGrants.length > 0 && resolved.activeTemporaryGrants.length === resolved.activeGrants.length,
        earliestExpiry,
        scopeSummary: topGrant ? describeScopeHe(topGrant) : undefined,
      });
    } else if (ms?.status === MembershipStatus.PENDING) {
      pendingMemberships.push({
        membership: ms,
        club,
        roleLabel: getRoleLabel(ms.role, gender),
      });
    }
  });

  return {
    highestTier,
    authorizedClubs,
    pendingMemberships,
    canAccessSuperAdmin: isSuperAdmin || Boolean(isOwner) || highestTier >= ManagementTier.GLOBAL_ADMIN,
  };
};

export const canUserAccessClub = (params: {
  clubId: string | null;
  userEmail?: string | null;
  isSuperAdmin: boolean;
  isOwner?: boolean;
  memberships: ClubMembership[];
  accessGrants: AccessGrant[];
  clubs: Club[];
}): boolean => {
  if (!params.clubId) return false;
  const vis = computeUserScopeVisibility(params);
  return vis.authorizedClubs.some((entry) => entry.club.id === params.clubId);
};

export const hasManagementHomeAccess = (params: {
  userEmail?: string | null;
  isSuperAdmin: boolean;
  isOwner?: boolean;
  memberships: ClubMembership[];
  accessGrants: AccessGrant[];
  clubs: Club[];
  userProfile?: UserProfile | null;
}): boolean => {
  if (!params.userEmail) return false;
  const vis = computeUserScopeVisibility(params);
  return vis.canAccessSuperAdmin || vis.authorizedClubs.length > 0;
};
