import { Club } from '../../types';
import { PollEvent } from '../../types/whatsapp';
import { computeNextClubSession, UpcomingSessionInfo } from '../scheduleService';

export interface PollActivityWindow {
  displayDate: string;
  displayTime: string;
  targetIsoDate?: string;
  isExpired: boolean;
}

const parseTimeParts = (timeStr?: string): { h: number; m: number } | null => {
  if (!timeStr) return null;
  const [hRaw, mRaw] = timeStr.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return { h, m };
};

const computeSessionEndMs = (session: UpcomingSessionInfo): number => {
  const [y, m, d] = session.effectiveDate.split('-').map(Number);
  if (!y || !m || !d) return 0;

  const start = parseTimeParts(session.startTime) || { h: 9, m: 0 };
  const parsedEnd = parseTimeParts(session.endTime);

  let endH = parsedEnd ? parsedEnd.h : Math.min(23, start.h + 2);
  let endM = parsedEnd ? parsedEnd.m : start.m;

  if (parsedEnd && endH * 60 + endM <= start.h * 60 + start.m) {
    endH = Math.min(23, start.h + 2);
    endM = start.m;
  }

  return new Date(y, m - 1, d, endH, endM, 0, 0).getTime();
};

const formatTargetActivityDate = (session: UpcomingSessionInfo): string => {
  const [, mm, dd] = session.effectiveDate.split('-');
  return mm && dd ? `${session.dayName} · ${dd}.${mm}` : session.displayDate;
};

const formatTargetActivityTime = (session: UpcomingSessionInfo): string =>
  session.endTime ? `${session.startTime}–${session.endTime}` : session.startTime;

export const resolvePollActivityWindow = (
  poll: PollEvent,
  club?: Club | null,
  nowMs: number = Date.now()
): PollActivityWindow => {
  const sched = club?.defaultSchedule;
  if (!sched || sched.dayOfWeek === undefined || !sched.startTime) {
    return { displayDate: poll.displayDate, displayTime: poll.displayTime, isExpired: false };
  }

  const hasKnownCreatedAt = poll.createdAtMs > 0;
  if (!hasKnownCreatedAt && !poll.hasPendingTimestamp) {
    return { displayDate: poll.displayDate, displayTime: poll.displayTime, isExpired: false };
  }

  const referenceMs = hasKnownCreatedAt ? poll.createdAtMs : nowMs;
  const refDate = new Date(referenceMs);

  let session = computeNextClubSession(club, refDate);
  if (!session) {
    return { displayDate: poll.displayDate, displayTime: poll.displayTime, isExpired: false };
  }

  let sessionEndMs = computeSessionEndMs(session);

  if (sessionEndMs > 0 && referenceMs > sessionEndMs) {
    const nextDayRef = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() + 1);
    const nextSession = computeNextClubSession(club, nextDayRef);
    if (nextSession) {
      session = nextSession;
      sessionEndMs = computeSessionEndMs(nextSession);
    }
  }

  const isExpired = hasKnownCreatedAt && sessionEndMs > 0 && nowMs > sessionEndMs;

  return {
    displayDate: formatTargetActivityDate(session),
    displayTime: formatTargetActivityTime(session),
    targetIsoDate: session.effectiveDate,
    isExpired,
  };
};
