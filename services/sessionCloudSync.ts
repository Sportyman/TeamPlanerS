import { doc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { db } from '../firebase';
import { ClubID, Person, SessionState, Team } from '../types';
import { addLog } from './logging/systemLogger';
import { acquireManagedSubscription } from './clubSubscriptionManager';

const TAB_ID = `tab_${Math.random().toString(36).slice(2, 10)}`;

const compactPerson = (p: Person): Record<string, unknown> => {
  const out: Record<string, unknown> = {
    id: String(p.id),
    clubId: String(p.clubId),
    name: String(p.name || ''),
    gender: p.gender,
    role: p.role,
    rank: Number(p.rank || 1),
    isSkipper: Boolean(p.isSkipper),
    tags: Array.isArray(p.tags) ? p.tags.slice(0, 25) : [],
  };
  if (p.preferredBoatType) out.preferredBoatType = String(p.preferredBoatType);
  if (p.photoURL) out.photoURL = String(p.photoURL).slice(0, 600);
  if (p.phone) out.phone = String(p.phone).slice(0, 40);
  if (p.notes) out.notes = String(p.notes).slice(0, 1000);
  if (p.genderConstraint) out.genderConstraint = p.genderConstraint;
  if (p.mustPairWith?.length) out.mustPairWith = p.mustPairWith.slice(0, 20);
  if (p.preferPairWith?.length) out.preferPairWith = p.preferPairWith.slice(0, 20);
  if (p.cannotPairWith?.length) out.cannotPairWith = p.cannotPairWith.slice(0, 20);
  if (p.isWhatsAppGroupOnly) out.isWhatsAppGroupOnly = true;
  return out;
};

const compactTeams = (teams: Team[]): Array<Record<string, unknown>> =>
  teams.slice(0, 80).map((t) => {
    const out: Record<string, unknown> = {
      id: String(t.id),
      boatType: String(t.boatType),
      boatCount: Number(t.boatCount || 1),
      members: (t.members || []).map(compactPerson),
    };
    if (t.buddyGroup) out.buddyGroup = String(t.buddyGroup);
    if (t.warnings?.length) out.warnings = t.warnings.slice(0, 10);
    return out;
  });

const normalizeInventory = (inv: Record<string, number> | undefined): Record<string, number> => {
  const clean: Record<string, number> = {};
  if (!inv || typeof inv !== 'object') return clean;
  Object.entries(inv).forEach(([k, v]) => {
    if (typeof v === 'number' && Number.isFinite(v)) clean[k] = v;
  });
  return clean;
};

export const buildSessionFingerprint = (session: SessionState | undefined): string => {
  if (!session) return 'empty';
  const ids = [...(session.presentPersonIds || [])].sort().join(',');
  const inv = Object.entries(session.inventory || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${Number(v) || 0}`)
    .join(',');
  const teams = (session.teams || [])
    .map((t) =>
      `${t.id}:${t.boatType}:${t.boatCount}:${t.buddyGroup || ''}:${(t.members || [])
        .map((m) => `${m.id}/${m.role}/${m.isSkipper ? 1 : 0}/${m.preferredBoatType || ''}/${m.name}`)
        .join('+')}`
    )
    .join('|');
  return `${ids}##${inv}##${teams}`;
};

let permissionDeniedWarned = false;
const blockedClubs = new Set<string>();

export const isClubSessionSyncBlocked = (clubId: ClubID): boolean => blockedClubs.has(clubId);

export const resetClubSessionSyncBlocks = (): void => {
  blockedClubs.clear();
  permissionDeniedWarned = false;
};

export interface CloudSessionPayload {
  session: SessionState;
  updatedAtMs: number;
  writerTabId?: string;
}

export const subscribeToClubSession = (
  clubId: ClubID,
  onRemote: (payload: CloudSessionPayload | null) => void
): Unsubscribe => {
  if (blockedClubs.has(clubId)) return () => {};

  const listenersKey = `club-session:${clubId}`;
  return acquireManagedSubscription(
    listenersKey,
    () =>
      onSnapshot(
        doc(db, 'club_sessions', clubId),
        (snap) => {
          if (!snap.exists()) {
            onRemote(null);
            return;
          }
          const data = snap.data();
          if (data.writerTabId === TAB_ID) return;
          const session: SessionState = {
            inventory: normalizeInventory(data.inventory),
            presentPersonIds: Array.isArray(data.presentPersonIds) ? data.presentPersonIds.map(String) : [],
            teams: Array.isArray(data.teams) ? (data.teams as Team[]) : [],
          };
          onRemote({
            session,
            updatedAtMs: typeof data.updatedAtMs === 'number' ? data.updatedAtMs : 0,
            writerTabId: typeof data.writerTabId === 'string' ? data.writerTabId : undefined,
          });
        },
        (err) => {
          const code = (err as { code?: string })?.code || '';
          if (code === 'permission-denied') {
            blockedClubs.add(clubId);
            if (!permissionDeniedWarned) {
              permissionDeniedWarned = true;
              addLog('Cloud session sync paused pending Firestore rules update', 'WARN');
            }
          } else {
            addLog(`Cloud session subscribe error (${clubId}): ${err.message}`, 'WARN');
          }
        }
      ),
    8000
  );
};

export const saveClubSessionToCloud = async (
  clubId: ClubID,
  session: SessionState,
  userUid: string
): Promise<boolean> => {
  if (!clubId || !userUid || blockedClubs.has(clubId)) return false;
  const nowMs = Math.floor(Date.now());
  try {
    await setDoc(doc(db, 'club_sessions', clubId), {
      clubId,
      inventory: normalizeInventory(session.inventory),
      presentPersonIds: (session.presentPersonIds || []).slice(0, 300).map(String),
      teams: compactTeams(session.teams || []),
      updatedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
      updatedByUid: userUid,
      writerTabId: TAB_ID,
    });
    return true;
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied') {
      blockedClubs.add(clubId);
      if (!permissionDeniedWarned) {
        permissionDeniedWarned = true;
        addLog('Cloud session write paused pending Firestore rules update', 'WARN');
      }
    } else {
      addLog(`Failed to save club session (${clubId}): ${err}`, 'WARN');
    }
    return false;
  }
};
