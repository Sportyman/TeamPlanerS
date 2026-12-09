import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { Club, Team } from '../../types';
import { UpcomingSessionInfo } from '../scheduleService';
import {
  buildPublicSharePayloadObject,
  PublicSharePayload,
  sanitizeParsedSharePayload,
} from './sharePayloadSanitizer';

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const POST_ACTIVITY_BUFFER_MS = 8 * 60 * 60 * 1000;
const MAX_SHARE_TTL_MS = 14 * 24 * 60 * 60 * 1000;

const parseTimeMinutes = (hhmm?: string): number | null => {
  if (!hhmm) return null;
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
};

const computeShareExpirationMs = (upcoming?: UpcomingSessionInfo | null): number => {
  const now = Date.now();
  if (!upcoming?.effectiveDate) return now + DEFAULT_TTL_MS;
  const parts = upcoming.effectiveDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return now + DEFAULT_TTL_MS;
  const [y, month, day] = parts;

  const explicitEndMin = parseTimeMinutes(upcoming.endTime);
  const startMin = parseTimeMinutes(upcoming.startTime);
  const endMinutes = explicitEndMin ?? (startMin !== null ? startMin + 150 : 13 * 60);

  const endDate = new Date(y, month - 1, day, 0, 0, 0, 0);
  endDate.setMinutes(endMinutes);
  return Math.min(now + MAX_SHARE_TTL_MS, Math.max(now + MIN_SESSION_TTL_MS, endDate.getTime() + POST_ACTIVITY_BUFFER_MS));
};

const generateShareId = (): string => {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

export const createEphemeralShare = async (params: {
  clubId: string;
  teams: Team[];
  club?: Club | null;
  upcoming?: UpcomingSessionInfo | null;
  boatLabels: Record<string, string>;
}): Promise<{ shareId: string; expiresAt: string }> => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('נדרשת התחברות כדי ליצור קישור שיתוף');
  const shareId = generateShareId();
  const createdAt = new Date().toISOString();
  const expiresAtMs = computeShareExpirationMs(params.upcoming);
  const expiresAt = new Date(expiresAtMs).toISOString();
  const sanitized = buildPublicSharePayloadObject({
    teams: params.teams,
    club: params.club,
    upcoming: params.upcoming,
    boatLabels: params.boatLabels,
    maskNames: true,
    expiresAt,
  });

  await setDoc(doc(db, 'shared_pairings', shareId), {
    ...sanitized,
    clubId: params.clubId,
    createdBy: uid,
    createdAt,
    expiresAt,
    expiresAtMs,
  });

  return { shareId, expiresAt };
};

export const fetchEphemeralShare = async (shareId: string): Promise<PublicSharePayload> => {
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(shareId)) {
    throw new Error('מזהה השיתוף אינו תקין.');
  }
  const snap = await getDoc(doc(db, 'shared_pairings', shareId));
  if (!snap.exists()) {
    throw new Error('קישור השיתוף לא נמצא או שהוסר.');
  }
  const data = snap.data();
  const expMs = typeof data.expiresAtMs === 'number'
    ? data.expiresAtMs
    : (typeof data.expiresAt === 'string' ? Date.parse(data.expiresAt) : NaN);
  if (Number.isFinite(expMs) && Date.now() > expMs) {
    throw new Error('תוקף קישור השיתוף פג.');
  }
  return sanitizeParsedSharePayload(data);
};
