import { auth } from '../../firebase';
import { getUserProfile, getUserMemberships } from '../profileService';
import { fetchGlobalConfig } from '../syncService';
import { fetchUserAccessGrants } from './accessGrantService';
import { clearProfileMemCache } from '../membershipHydration';
import { clearCrossClubEnrichmentCache } from '../crossClubEnrichmentService';
import { clearManagedSubscriptions } from '../clubSubscriptionManager';
import { clearSharedWhatsAppCaches } from '../whatsapp/sharedWaSubscriptions';
import { isGrantActive } from './rbacService';
import { canUserAccessClub, computeUserScopeVisibility } from './clubVisibilityService';
import { addLog } from '../logging/systemLogger';
import { Club, ClubID, ClubMembership, MembershipStatus, UserProfile } from '../../types';
import { AccessGrant, ManagementTier } from '../../types/rbac';

export const APP_OWNER_EMAIL = 'shay4383@gmail.com';
export const UNAUTHORIZED_ACCOUNT_MSG =
  'אין לחשבון זה הרשאת גישה למערכת. יש לפנות למנהל המערכת לקבלת הרשאה או קישור הזמנה.';

export const clearLocalCachesOnLogout = () => {
  clearProfileMemCache();
  clearCrossClubEnrichmentCache();
  clearSharedWhatsAppCaches();
  clearManagedSubscriptions();
  try {
    localStorage.removeItem('etgarim-storage');
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('teamplaner_wa_poll_sync_')) {
        localStorage.removeItem(key);
      }
    });
  } catch {
    // Ignore storage access errors in restricted contexts
  }
};

export interface StoreResourceSnapshot {
  superAdmins: string[];
  protectedAdmins: string[];
  clubs: Club[];
  activeClub: ClubID | null;
  hasPendingInvite: boolean;
}

export interface ResolveResourcesParams {
  uid: string;
  userEmail: string;
  getStoreSnapshot: () => StoreResourceSnapshot;
}

export type ResolveResourcesResult =
  | { authorized: false }
  | {
      authorized: true;
      profile: UserProfile | null;
      memberships: ClubMembership[];
      accessGrants: AccessGrant[];
      isOwner: boolean;
      isSuperAdmin: boolean;
      activeStillPermitted: boolean;
    };

export async function resolveUserResources(
  params: ResolveResourcesParams,
): Promise<ResolveResourcesResult> {
  const t0 = performance.now();
  addLog('resolveUserResources: start', 'SYNC');
  await fetchGlobalConfig(true);
  const currentEmail =
    params.userEmail.toLowerCase().trim() ||
    auth.currentUser?.email?.toLowerCase().trim() ||
    '';

  const membershipMeta = { ok: false };
  const grantMeta = { ok: false };

  const [profile, memberships, accessGrants] = await Promise.all([
    getUserProfile(params.uid),
    getUserMemberships(params.uid, membershipMeta),
    fetchUserAccessGrants(params.uid, currentEmail, grantMeta),
  ]);

  const { superAdmins, protectedAdmins, clubs, activeClub, hasPendingInvite } =
    params.getStoreSnapshot();

  const isOwner =
    currentEmail === APP_OWNER_EMAIL ||
    protectedAdmins.some((a) => a.toLowerCase() === currentEmail);
  const hasGlobalGrant = accessGrants.some(
    (g) => isGrantActive(g) && g.scope.type === 'GLOBAL' && g.tier >= ManagementTier.GLOBAL_ADMIN,
  );
  const isSuperAdmin =
    isOwner || hasGlobalGrant || superAdmins.some((a) => a.toLowerCase() === currentEmail);

  const visibility = computeUserScopeVisibility({
    userEmail: currentEmail,
    isSuperAdmin,
    isOwner,
    memberships,
    accessGrants,
    clubs,
    userProfile: profile,
  });

  const hasValidMembership = memberships.some(
    (m) => m.status === MembershipStatus.ACTIVE || m.status === MembershipStatus.PENDING,
  );
  const hasAnyPermission =
    isOwner ||
    isSuperAdmin ||
    visibility.authorizedClubs.length > 0 ||
    accessGrants.some((g) => isGrantActive(g)) ||
    hasValidMembership;

  const isInviteRoute =
    typeof window !== 'undefined' &&
    (window.location.hash.startsWith('#/join/') || window.location.hash.includes('invite='));

  addLog('resolveUserResources: resolved', 'SYNC', {
    ms: Math.round(performance.now() - t0),
    membershipServerOk: membershipMeta.ok,
    grantServerOk: grantMeta.ok,
    profileFound: Boolean(profile),
    membershipsCount: memberships.length,
    grantsCount: accessGrants.length,
    clubsCount: clubs.length,
    authorizedClubsCount: visibility.authorizedClubs.length,
    isOwner,
    isSuperAdmin,
    hasAnyPermission,
  });

  if (membershipMeta.ok && grantMeta.ok && !hasAnyPermission && !hasPendingInvite && !isInviteRoute) {
    addLog('resolveUserResources: rejected zero-permission account', 'WARN');
    return { authorized: false };
  }

  const activeStillPermitted = canUserAccessClub({
    clubId: activeClub,
    userEmail: currentEmail,
    isSuperAdmin,
    isOwner,
    memberships,
    accessGrants,
    clubs,
  });

  return {
    authorized: true,
    profile,
    memberships,
    accessGrants,
    isOwner,
    isSuperAdmin,
    activeStillPermitted,
  };
}
