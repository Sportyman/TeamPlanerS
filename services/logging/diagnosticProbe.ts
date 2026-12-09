import { useAppStore } from '../../store';
import { APP_VERSION } from '../../config/version';
import { isGrantActive } from '../auth/rbacService';
import { computeUserScopeVisibility } from '../auth/clubVisibilityService';
import { sanitizeLogMessage } from './logSanitizer';
import { addLog, buildDiagnosticReport, getSystemLogs } from './systemLogger';
import { runFirestoreProbes } from './firestoreProbes';

const checkIndexedDb = (): Promise<boolean> =>
  new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(false);
      const req = indexedDB.open('__etgarim_idb_probe__', 1);
      const timer = setTimeout(() => resolve(false), 1200);
      req.onsuccess = () => {
        clearTimeout(timer);
        try { req.result.close(); } catch {}
        resolve(true);
      };
      req.onerror = () => { clearTimeout(timer); resolve(false); };
      req.onblocked = () => { clearTimeout(timer); resolve(false); };
    } catch {
      resolve(false);
    }
  });

const checkLocalStorage = (): boolean => {
  try {
    const k = '__etgarim_ls_probe__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
};

const collectEnvironmentSnapshot = async () => {
  let isInIframe = false;
  try { isInIframe = window.self !== window.top; } catch { isInIframe = true; }
  const metaRef = document.querySelector('meta[name="referrer"]')?.getAttribute('content') || 'none';
  let refOrigin = 'empty';
  try { refOrigin = document.referrer ? new URL(document.referrer).origin : 'empty'; } catch { refOrigin = 'unparseable'; }

  return {
    appVersion: APP_VERSION,
    origin: window.location.origin,
    hash: sanitizeLogMessage(window.location.hash || '#/'),
    isInIframe,
    documentReferrerOrigin: refOrigin,
    metaReferrer: metaRef,
    online: navigator.onLine,
    cookiesEnabled: navigator.cookieEnabled,
    localStorageOk: checkLocalStorage(),
    indexedDBOk: await checkIndexedDb(),
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    userAgent: navigator.userAgent,
  };
};

const collectStoreSnapshot = () => {
  const s = useAppStore.getState();
  const vis = s.user
    ? computeUserScopeVisibility({
        userEmail: s.user.email,
        isSuperAdmin: Boolean(s.user.isAdmin),
        isOwner: Boolean(s.user.isOwner),
        memberships: s.memberships,
        accessGrants: s.accessGrants,
        clubs: s.clubs,
        userProfile: s.userProfile,
      })
    : null;

  return {
    authInitialized: s.authInitialized,
    isLoadingResources: s.isLoadingResources,
    isInitialLoading: s.isInitialLoading,
    hasHydrated: s._hasHydrated,
    syncStatus: s.syncStatus,
    authError: s.authError ? sanitizeLogMessage(s.authError) : null,
    activeClub: s.activeClub,
    user: s.user ? { uidLen: s.user.uid.length, isAdmin: s.user.isAdmin, isOwner: Boolean(s.user.isOwner) } : null,
    userProfilePresent: Boolean(s.userProfile),
    superAdminsCount: s.superAdmins.length,
    protectedAdminsCount: s.protectedAdmins.length,
    clubsCount: s.clubs.length,
    clubsList: s.clubs.map((c) => ({ id: c.id, label: c.label, hasSched: Boolean(c.defaultSchedule) })),
    membershipsCount: s.memberships.length,
    memberships: s.memberships.map((m) => ({ clubId: m.clubId, status: m.status, role: m.role, accessLevel: m.accessLevel })),
    accessGrantsCount: s.accessGrants.length,
    accessGrants: s.accessGrants.map((g) => ({ id: g.id, tier: g.tier, scope: g.scope, isActive: g.isActive, activeNow: isGrantActive(g) })),
    visibility: vis
      ? {
          highestTier: vis.highestTier,
          canAccessSuperAdmin: vis.canAccessSuperAdmin,
          authorizedClubs: vis.authorizedClubs.map((a) => ({ id: a.club.id, tier: a.tier })),
          pendingCount: vis.pendingMemberships.length,
        }
      : null,
    peopleCount: s.people.length,
    locationsCount: s.locations.length,
    notificationsCount: s.notifications.length,
    sessionClubKeys: Object.keys(s.sessions || {}),
  };
};

export const buildFullDiagnosticReport = async (): Promise<string> => {
  addLog('Diagnostic probe triggered by user', 'INFO');
  const activeClub = useAppStore.getState().activeClub;
  const [env, probes] = await Promise.all([collectEnvironmentSnapshot(), runFirestoreProbes(activeClub)]);
  const storeSnap = collectStoreSnapshot();
  const baseReport = buildDiagnosticReport();

  const sections = [
    baseReport,
    '',
    '=== Deep Environment Snapshot ===',
    JSON.stringify(env, null, 2),
    '',
    '=== Zustand Store & Visibility Snapshot ===',
    JSON.stringify(storeSnap, null, 2),
    '',
    '=== Live Auth & Firestore Probes ===',
    JSON.stringify(probes, null, 2),
  ];

  return sections.join('\n');
};

export const exportFullDiagnosticLog = async (): Promise<{ entriesCount: number }> => {
  const report = await buildFullDiagnosticReport();
  const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const a = document.createElement('a');
  a.href = url;
  a.download = `etgarim-diagnostics-${stamp}.log`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { entriesCount: getSystemLogs().length };
};
