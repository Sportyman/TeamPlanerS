import { collection, doc, getDoc, getDocFromServer, getDocs, getDocsFromServer, query, where } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { useAppStore } from '../../store';
import { APP_VERSION } from '../../config/version';
import { withTimeout } from '../firestoreTimeout';
import { isGrantActive } from '../auth/rbacService';
import { computeUserScopeVisibility } from '../auth/clubVisibilityService';
import { sanitizeLogMessage } from './logSanitizer';
import { addLog, buildDiagnosticReport, getSystemLogs } from './systemLogger';

interface ProbeResult {
  name: string;
  ok: boolean;
  ms: number;
  detail: Record<string, unknown>;
}

const formatErr = (err: unknown) => {
  const e = err as { code?: string; name?: string; message?: string } | null;
  return {
    code: e?.code || e?.name || 'unknown',
    message: sanitizeLogMessage((e?.message || String(err)).slice(0, 260)),
  };
};

const runTimedProbe = async (name: string, fn: () => Promise<Record<string, unknown>>): Promise<ProbeResult> => {
  const t0 = performance.now();
  try {
    const detail = await withTimeout(fn(), 3500, `probe:${name}`);
    return { name, ok: true, ms: Math.round(performance.now() - t0), detail };
  } catch (err) {
    return { name, ok: false, ms: Math.round(performance.now() - t0), detail: formatErr(err) };
  }
};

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

const runFirestoreProbes = async (): Promise<ProbeResult[]> => {
  const fbUser = auth.currentUser;
  const authProbe = await runTimedProbe('firebase_auth', async () => {
    if (!fbUser) return { signedIn: false };
    const token = await fbUser.getIdToken(false).catch(() => '');
    return {
      signedIn: true,
      emailVerified: fbUser.emailVerified,
      providers: fbUser.providerData.map((p) => p.providerId),
      idTokenPresent: token.length > 0,
    };
  });

  const configProbe = await runTimedProbe('firestore_config_global_server', async () => {
    const snap = await getDocFromServer(doc(db, 'config', 'global'));
    return { exists: snap.exists(), fromCache: snap.metadata.fromCache };
  });

  const clubsServerProbe = await runTimedProbe('firestore_clubs_server', async () => {
    const snap = await getDocsFromServer(collection(db, 'clubs'));
    return { count: snap.size, ids: snap.docs.map((d) => d.id), fromCache: snap.metadata.fromCache };
  });

  const clubsCacheProbe = await runTimedProbe('firestore_clubs_cache', async () => {
    const snap = await getDocs(collection(db, 'clubs'));
    return { count: snap.size, fromCache: snap.metadata.fromCache };
  });

  if (!fbUser) return [authProbe, configProbe, clubsServerProbe, clubsCacheProbe];

  const uid = fbUser.uid;
  const [profileProbe, membershipProbe, grantProbe] = await Promise.all([
    runTimedProbe('firestore_profile_server', async () => {
      const snap = await getDocFromServer(doc(db, 'profiles', uid));
      return { exists: snap.exists(), fromCache: snap.metadata.fromCache };
    }),
    runTimedProbe('firestore_memberships_server', async () => {
      const snap = await getDocsFromServer(query(collection(db, 'memberships'), where('uid', '==', uid)));
      return { count: snap.size, fromCache: snap.metadata.fromCache };
    }),
    runTimedProbe('firestore_grants_uid_server', async () => {
      const snap = await getDocsFromServer(query(collection(db, 'access_grants'), where('uid', '==', uid), where('isActive', '==', true)));
      return { count: snap.size, fromCache: snap.metadata.fromCache };
    }),
  ]);

  return [authProbe, configProbe, clubsServerProbe, clubsCacheProbe, profileProbe, membershipProbe, grantProbe];
};

export const buildFullDiagnosticReport = async (): Promise<string> => {
  addLog('Diagnostic probe triggered by user', 'INFO');
  const [env, probes] = await Promise.all([collectEnvironmentSnapshot(), runFirestoreProbes()]);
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
