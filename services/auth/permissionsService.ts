import { AccessLevel, Role, ClubMembership, ClubID, Club } from '../../types';
import { AccessGrant } from '../../types/rbac';
import { resolveEffectiveClubAccess, tierToLegacyAccessLevel } from './rbacService';

/**
 * Calculates the effective access level for a user in a specific club.
 * Combines 6-tier AccessGrants with legacy club memberships,
 * without granting staff dashboard access to regular volunteers.
 */
export const calculateEffectiveAccess = (
  userEmail: string,
  isSuperAdmin: boolean,
  memberships: ClubMembership[],
  activeClubId: ClubID | null,
  accessGrants: AccessGrant[] = [],
  clubs: Club[] = [],
  isOwner = false
): AccessLevel => {
  if (isSuperAdmin || isOwner) return AccessLevel.SUPER_ADMIN;

  if (accessGrants.length > 0 && activeClubId) {
    const club = clubs.find((c) => c.id === activeClubId) || null;
    const resolved = resolveEffectiveClubAccess({
      userEmail,
      isSuperAdmin: false,
      isOwner: false,
      memberships,
      accessGrants,
      club,
      activeClubId,
    });
    const grantLevel = tierToLegacyAccessLevel(resolved.tier);
    if (grantLevel >= AccessLevel.STAFF) return grantLevel;
  }

  if (!activeClubId) return AccessLevel.NONE;

  const membership = memberships.find((m) => m.clubId === activeClubId && m.status === 'ACTIVE');
  if (!membership) return AccessLevel.NONE;

  if (membership.accessLevel !== undefined) {
    return membership.accessLevel;
  }

  switch (membership.role) {
    case Role.INSTRUCTOR:
      return AccessLevel.STAFF;
    case Role.VOLUNTEER:
    case Role.MEMBER:
      return AccessLevel.MEMBER;
    default:
      return AccessLevel.NONE;
  }
};

export const hasAccess = (current: AccessLevel, required: AccessLevel): boolean => {
  return current >= required;
};
