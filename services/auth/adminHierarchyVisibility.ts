import { AccessLevel, ClubMembership } from '../../types';
import { AccessGrant, ManagementTier } from '../../types/rbac';
import { legacyMembershipToTier } from './rbacService';
import { APP_OWNER_EMAIL } from './userResourceLoader';

const normalizeEmail = (value?: string | null): string =>
  typeof value === 'string' ? value.toLowerCase().trim() : '';

const raiseTier = (map: Map<string, ManagementTier>, key: string, tier: ManagementTier): void => {
  if (!key) return;
  const prev = map.get(key) ?? ManagementTier.PARTICIPANT;
  if (tier > prev) map.set(key, tier);
};

export const getSuperAdminEntryTier = (
  email: string,
  protectedAdmins: string[]
): ManagementTier => {
  const norm = normalizeEmail(email);
  const isOwner =
    norm === APP_OWNER_EMAIL ||
    protectedAdmins.some((a) => normalizeEmail(a) === norm);
  return isOwner ? ManagementTier.APP_OWNER : ManagementTier.GLOBAL_ADMIN;
};

/**
 * Visibility hierarchy for the System Management screen:
 * - APP_OWNER sees all managers (owners, super admins, and every lower tier).
 * - Non-owners NEVER see owners (APP_OWNER) or super admins (GLOBAL_ADMIN).
 * - Any manager below APP_OWNER only sees managers strictly below their own tier.
 */
export const canViewerSeeTargetTier = (
  viewerTier: ManagementTier,
  targetTier: ManagementTier
): boolean => {
  if (viewerTier >= ManagementTier.APP_OWNER) return true;
  if (targetTier >= ManagementTier.GLOBAL_ADMIN) return false;
  return targetTier < viewerTier;
};

export const canViewerManageTargetTier = (
  viewerTier: ManagementTier,
  targetTier: ManagementTier
): boolean => {
  if (viewerTier >= ManagementTier.APP_OWNER) {
    return targetTier < ManagementTier.APP_OWNER;
  }
  return canViewerSeeTargetTier(viewerTier, targetTier);
};

export const isTargetHiddenFromViewerByEmail = (
  email: string | undefined | null,
  viewerTier: ManagementTier,
  protectedAdmins: string[],
  superAdmins: string[]
): boolean => {
  if (viewerTier >= ManagementTier.APP_OWNER) return false;
  const norm = normalizeEmail(email);
  if (!norm) return false;
  const isOwner =
    norm === APP_OWNER_EMAIL ||
    protectedAdmins.some((a) => normalizeEmail(a) === norm);
  if (isOwner) return true;
  const isSuper = superAdmins.some((a) => normalizeEmail(a) === norm);
  return isSuper;
};

export const membershipEffectiveTier = (m: ClubMembership): ManagementTier => {
  const mapped = legacyMembershipToTier(m);
  if (mapped > ManagementTier.PARTICIPANT) return mapped;
  const level = m.accessLevel ?? AccessLevel.NONE;
  if (level >= AccessLevel.SUPER_ADMIN) return ManagementTier.GLOBAL_ADMIN;
  if (level >= AccessLevel.CLUB_ADMIN) return ManagementTier.CLUB_COORDINATOR;
  if (level >= AccessLevel.STAFF) return ManagementTier.INSTRUCTOR;
  return ManagementTier.PARTICIPANT;
};

export interface TargetTierIndex {
  getTierForTarget: (
    uid?: string,
    email?: string,
    fallbackTier?: ManagementTier
  ) => ManagementTier;
}

export const buildTargetTierIndex = (params: {
  protectedAdmins: string[];
  superAdmins: string[];
  grants: AccessGrant[];
  clubAdmins: ClubMembership[];
  profileEmailsByUid?: Record<string, string>;
  currentUser?: { uid: string; email: string; isOwner?: boolean; isAdmin?: boolean } | null;
}): TargetTierIndex => {
  const {
    protectedAdmins,
    superAdmins,
    grants,
    clubAdmins,
    profileEmailsByUid = {},
    currentUser,
  } = params;

  const tierByEmail = new Map<string, ManagementTier>();
  const tierByUid = new Map<string, ManagementTier>();
  const uidToEmail = new Map<string, string>();

  raiseTier(tierByEmail, APP_OWNER_EMAIL, ManagementTier.APP_OWNER);
  protectedAdmins.forEach((email) =>
    raiseTier(tierByEmail, normalizeEmail(email), ManagementTier.APP_OWNER)
  );
  superAdmins.forEach((email) =>
    raiseTier(tierByEmail, normalizeEmail(email), ManagementTier.GLOBAL_ADMIN)
  );

  Object.entries(profileEmailsByUid).forEach(([uid, email]) => {
    const norm = normalizeEmail(email);
    if (uid && norm) uidToEmail.set(uid, norm);
  });

  if (currentUser?.uid) {
    const norm = normalizeEmail(currentUser.email);
    if (norm) uidToEmail.set(currentUser.uid, norm);
    const selfTier = currentUser.isOwner
      ? ManagementTier.APP_OWNER
      : currentUser.isAdmin
      ? ManagementTier.GLOBAL_ADMIN
      : ManagementTier.PARTICIPANT;
    if (selfTier > ManagementTier.PARTICIPANT) {
      raiseTier(tierByUid, currentUser.uid, selfTier);
      if (norm) raiseTier(tierByEmail, norm, selfTier);
    }
  }

  grants.forEach((g) => {
    const normEmail = normalizeEmail(g.email);
    if (g.uid && normEmail) uidToEmail.set(g.uid, normEmail);
    raiseTier(tierByUid, g.uid, g.tier);
    if (normEmail) raiseTier(tierByEmail, normEmail, g.tier);
    if (g.uid.includes('@')) raiseTier(tierByEmail, normalizeEmail(g.uid), g.tier);
  });

  clubAdmins.forEach((m) => {
    const mTier = membershipEffectiveTier(m);
    const raw = m as ClubMembership & { email?: string; contactEmail?: string };
    const normEmail = normalizeEmail(
      raw.email || raw.contactEmail || profileEmailsByUid[m.uid] || (m.uid.includes('@') ? m.uid : '')
    );
    if (m.uid && normEmail) uidToEmail.set(m.uid, normEmail);
    raiseTier(tierByUid, m.uid, mTier);
    if (normEmail) raiseTier(tierByEmail, normEmail, mTier);
  });

  uidToEmail.forEach((normEmail, uid) => {
    const merged = Math.max(
      tierByUid.get(uid) ?? ManagementTier.PARTICIPANT,
      tierByEmail.get(normEmail) ?? ManagementTier.PARTICIPANT
    ) as ManagementTier;
    raiseTier(tierByUid, uid, merged);
    raiseTier(tierByEmail, normEmail, merged);
  });

  return {
    getTierForTarget: (uid, email, fallbackTier = ManagementTier.PARTICIPANT) => {
      const normEmail = normalizeEmail(email || (uid && uid.includes('@') ? uid : '') || (uid ? uidToEmail.get(uid) : ''));
      return Math.max(
        fallbackTier,
        uid ? (tierByUid.get(uid) ?? ManagementTier.PARTICIPANT) : ManagementTier.PARTICIPANT,
        normEmail ? (tierByEmail.get(normEmail) ?? ManagementTier.PARTICIPANT) : ManagementTier.PARTICIPANT
      ) as ManagementTier;
    },
  };
};
