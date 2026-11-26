import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { Club, Team } from '../../types';
import { UpcomingSessionInfo } from '../scheduleService';
import {
  buildPublicSharePayloadObject,
  PublicSharePayload,
  sanitizeParsedSharePayload,
} from './sharePayloadSanitizer';

const SHARE_TTL_MS = 24 * 60 * 60 * 1000;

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
  const expiresAt = new Date(Date.now() + SHARE_TTL_MS).toISOString();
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
    expiresAtMs: Date.now() + SHARE_TTL_MS,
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
    throw new Error('תוקף קישור השיתוף פג (24 שעות).');
  }
  return sanitizeParsedSharePayload(data);
};
