import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { withTimeout } from '../firestoreTimeout';
import { sanitizeLogMessage } from './logSanitizer';

export interface ProbeResult {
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

export const runFirestoreProbes = async (activeClub: string | null): Promise<ProbeResult[]> => {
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
  const userProbes = await Promise.all([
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
    runTimedProbe('firestore_polls_events_server', async () => {
      const snap = await getDocsFromServer(collection(db, 'polls_events'));
      return {
        count: snap.size,
        fromCache: snap.metadata.fromCache,
        sampleIds: snap.docs.slice(0, 5).map((d) => d.id),
      };
    }),
    runTimedProbe('firestore_poll_votes_server', async () => {
      const snap = await getDocsFromServer(query(collection(db, 'poll_votes'), limit(25)));
      return { sampledCount: snap.size, fromCache: snap.metadata.fromCache };
    }),
    runTimedProbe('firestore_whatsapp_members_server', async () => {
      const snap = await getDocsFromServer(query(collection(db, 'whatsapp_members'), limit(5)));
      const keySet = new Set<string>();
      const groupKeys = ['groups', 'groupNames', 'groupIds', 'chats', 'groupName', 'groupId', 'group', 'groupMap', 'groupsMap', 'memberGroups'];
      let docsWithGroupKeys = 0;
      const groupShapes: string[] = [];
      snap.docs.forEach((d) => {
        const data = d.data() || {};
        Object.keys(data).forEach((k) => keySet.add(k));
        const present = groupKeys.filter((k) => data[k] !== undefined && data[k] !== null);
        if (present.length > 0) {
          docsWithGroupKeys += 1;
          present.forEach((k) => {
            const v = data[k];
            const desc = Array.isArray(v) ? `${k}:arr(${v.length})` : `${k}:${typeof v}`;
            if (!groupShapes.includes(desc)) groupShapes.push(desc);
          });
        }
      });
      return {
        sampledCount: snap.size,
        fromCache: snap.metadata.fromCache,
        sampleDocKeys: Array.from(keySet).sort(),
        docsWithGroupKeys,
        groupShapes: groupShapes.slice(0, 10),
      };
    }),
    ...(activeClub
      ? [
          runTimedProbe('firestore_club_session_server', async () => {
            const snap = await getDocFromServer(doc(db, 'club_sessions', activeClub));
            return { clubId: activeClub, exists: snap.exists(), fromCache: snap.metadata.fromCache };
          }),
        ]
      : []),
  ]);

  return [authProbe, configProbe, clubsServerProbe, clubsCacheProbe, ...userProbes];
};
