import { Club } from '../types';
import { computeNextClubSession, UpcomingSessionInfo } from './scheduleService';

const parseTimeMinutes = (timeStr?: string): { h: number; m: number } | null => {
  if (!timeStr) return null;
  const [hRaw, mRaw] = timeStr.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return { h, m };
};

const toSessionBoundsMs = (session: UpcomingSessionInfo): { startMs: number; endMs: number } | null => {
  const [y, m, d] = session.effectiveDate.split('-').map(Number);
  if (!y || !m || !d) return null;
  const start = parseTimeMinutes(session.startTime) || { h: 9, m: 0 };
  const parsedEnd = parseTimeMinutes(session.endTime);
  const endMinutes = parsedEnd && parsedEnd.h * 60 + parsedEnd.m > start.h * 60 + start.m
    ? parsedEnd.h * 60 + parsedEnd.m
    : Math.min(23 * 60 + 59, (start.h + 2) * 60 + start.m);

  return {
    startMs: new Date(y, m - 1, d, start.h, start.m, 0, 0).getTime(),
    endMs: new Date(y, m - 1, d, Math.floor(endMinutes / 60), endMinutes % 60, 0, 0).getTime(),
  };
};

export const getNextUpcomingSessionStartMs = (
  club: Club,
  now: Date = new Date()
): number | null => {
  const nowMs = now.getTime();
  let session = computeNextClubSession(club, now);
  if (!session) return null;

  let bounds = toSessionBoundsMs(session);
  if (!bounds) return null;

  if (nowMs > bounds.endMs) {
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    session = computeNextClubSession(club, tomorrow);
    if (!session) return null;
    bounds = toSessionBoundsMs(session);
    if (!bounds) return null;
  }

  if (session.isCancelled) return null;
  return bounds.startMs;
};

export const findClosestUpcomingClubId = (
  clubs: Club[],
  now: Date = new Date()
): string | null => {
  let bestClubId: string | null = null;
  let bestStartMs = Infinity;

  clubs.forEach((club) => {
    const startMs = getNextUpcomingSessionStartMs(club, now);
    if (startMs !== null && startMs < bestStartMs) {
      bestStartMs = startMs;
      bestClubId = club.id;
    }
  });

  return bestClubId;
};
