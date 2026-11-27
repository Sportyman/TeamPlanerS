import { ClubID } from '../../types';
import { PollEvent } from '../../types/whatsapp';

const STORAGE_PREFIX = 'etgarim_unmatched_dismissed_v1_';

export const getUnmatchedGroupKey = (poll: PollEvent): string => {
  const groupKey = (poll.groupId || poll.group || '').trim().toLowerCase();
  if (groupKey && groupKey !== 'קבוצה כללית') return `grp:${groupKey}`;
  return `poll:${poll.pollId}`;
};

export const getDismissedUnmatchedKeys = (clubId?: ClubID): Set<string> => {
  if (!clubId) return new Set();
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${clubId}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
};

export const dismissUnmatchedPollsForClub = (clubId: ClubID | undefined, polls: PollEvent[]): Set<string> => {
  const existing = getDismissedUnmatchedKeys(clubId);
  const next = new Set(existing);
  polls.forEach((poll) => next.add(getUnmatchedGroupKey(poll)));
  if (clubId) {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${clubId}`, JSON.stringify(Array.from(next)));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
};

export const filterVisibleUnmatchedPolls = (polls: PollEvent[], dismissedKeys: Set<string>): PollEvent[] =>
  polls.filter((poll) => !dismissedKeys.has(getUnmatchedGroupKey(poll)));
