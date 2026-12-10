import { Unsubscribe } from 'firebase/firestore';
import { PollEvent, PollVote, WhatsAppMemberMapping } from '../../types/whatsapp';
import { acquireManagedSubscription, restartManagedSubscription } from '../clubSubscriptionManager';
import { addLog } from '../logging/systemLogger';
import {
  fetchPollsEventsFromServer,
  fetchRecentPollVotesForClub,
  fetchWhatsAppMembersFromServer,
  subscribeToPollsEvents,
  subscribeToWhatsAppMembers,
} from './whatsappSubscriptions';

const WA_GLOBAL_GRACE_MS = 30_000;
const VOTE_CACHE_TTL_MS = 60_000;

let cachedMembers: WhatsAppMemberMapping[] | null = null;
const memberListeners = new Set<(members: WhatsAppMemberMapping[]) => void>();
const memberErrorListeners = new Set<(err: Error) => void>();

let cachedPolls: PollEvent[] | null = null;
const pollListeners = new Set<(polls: PollEvent[]) => void>();
const pollErrorListeners = new Set<(err: Error) => void>();

const historicalVoteCache = new Map<string, { fetchedAt: number; votes: PollVote[] }>();
const inflightHistoricalVotes = new Map<string, Promise<PollVote[]>>();
let inflightServerRefresh: Promise<void> | null = null;

export const clearSharedWhatsAppCaches = (): void => {
  cachedMembers = null;
  cachedPolls = null;
  historicalVoteCache.clear();
  inflightHistoricalVotes.clear();
};

export const refreshSharedWhatsAppFromServer = async (userId?: string): Promise<void> => {
  historicalVoteCache.clear();
  inflightHistoricalVotes.clear();
  if (inflightServerRefresh) return inflightServerRefresh;

  inflightServerRefresh = (async () => {
    const [pollsRes, membersRes] = await Promise.allSettled([
      fetchPollsEventsFromServer(),
      fetchWhatsAppMembersFromServer(),
    ]);

    if (pollsRes.status === 'fulfilled') {
      cachedPolls = pollsRes.value;
      addLog('WA polls server refresh', 'WA', { totalPolls: pollsRes.value.length });
      pollListeners.forEach((cb) => cb(pollsRes.value));
    } else {
      const err = pollsRes.reason instanceof Error ? pollsRes.reason : new Error(String(pollsRes.reason));
      addLog('WA polls server refresh failed', 'ERROR', { message: err.message });
      pollErrorListeners.forEach((cb) => cb(err));
    }

    if (membersRes.status === 'fulfilled') {
      cachedMembers = membersRes.value;
      addLog('WA members server refresh', 'WA', { total: membersRes.value.length });
      memberListeners.forEach((cb) => cb(membersRes.value));
    } else {
      const err = membersRes.reason instanceof Error ? membersRes.reason : new Error(String(membersRes.reason));
      addLog('WA members server refresh failed', 'ERROR', { message: err.message });
      memberErrorListeners.forEach((cb) => cb(err));
    }

    if (userId) {
      restartManagedSubscription(`wa-polls:${userId}`);
      restartManagedSubscription(`wa-members:${userId}`);
    }
  })().finally(() => {
    inflightServerRefresh = null;
  });

  return inflightServerRefresh;
};

export const acquireSharedWhatsAppMembers = (
  userId: string,
  onData: (members: WhatsAppMemberMapping[]) => void,
  onError: (err: Error) => void
): Unsubscribe => {
  memberListeners.add(onData);
  memberErrorListeners.add(onError);
  if (cachedMembers) {
    onData(cachedMembers);
  }

  const release = acquireManagedSubscription(
    `wa-members:${userId}`,
    () => {
      addLog('WA shared members stream started', 'WA');
      return subscribeToWhatsAppMembers(
        (list) => {
          const isInitial = cachedMembers === null;
          const prevCount = cachedMembers?.length ?? -1;
          cachedMembers = list;
          if (isInitial || prevCount !== list.length) {
            const missingName = list.filter((m) => !m.pushName).length;
            const missingPic = list.filter((m) => !m.profilePicUrl).length;
            const withGroups = list.filter((m) => Boolean(m.groups?.length)).length;
            addLog('WA members snapshot', 'WA', { total: list.length, missingName, missingPic, withGroups });
          }
          memberListeners.forEach((cb) => cb(list));
        },
        (err) => {
          addLog('WA shared members stream error', 'ERROR', { message: err.message });
          memberErrorListeners.forEach((cb) => cb(err));
        }
      );
    },
    WA_GLOBAL_GRACE_MS
  );

  return () => {
    memberListeners.delete(onData);
    memberErrorListeners.delete(onError);
    release();
  };
};

export const acquireSharedPollsEvents = (
  userId: string,
  onData: (polls: PollEvent[]) => void,
  onError: (err: Error) => void
): Unsubscribe => {
  pollListeners.add(onData);
  pollErrorListeners.add(onError);
  if (cachedPolls) {
    onData(cachedPolls);
  }

  const release = acquireManagedSubscription(
    `wa-polls:${userId}`,
    () => {
      addLog('WA shared polls stream started', 'WA');
      return subscribeToPollsEvents(
        undefined,
        (list) => {
          const isInitial = cachedPolls === null;
          const prevCount = cachedPolls?.length ?? -1;
          cachedPolls = list;
          if (isInitial || prevCount !== list.length) {
            addLog('WA polls snapshot', 'WA', { totalPolls: list.length });
          }
          pollListeners.forEach((cb) => cb(list));
        },
        (err) => {
          addLog('WA shared polls stream error', 'ERROR', { message: err.message });
          pollErrorListeners.forEach((cb) => cb(err));
        }
      );
    },
    WA_GLOBAL_GRACE_MS
  );

  return () => {
    pollListeners.delete(onData);
    pollErrorListeners.delete(onError);
    release();
  };
};

export const fetchRecentPollVotesForClubCached = async (
  pollIds: string[],
  forceRefresh = false
): Promise<PollVote[]> => {
  const uniqueIds = Array.from(new Set(pollIds.filter(Boolean))).slice(0, 10);
  if (uniqueIds.length === 0) return [];
  const key = [...uniqueIds].sort().join(',');

  if (!forceRefresh) {
    const cached = historicalVoteCache.get(key);
    if (cached && Date.now() - cached.fetchedAt < VOTE_CACHE_TTL_MS) {
      return cached.votes;
    }
  } else {
    historicalVoteCache.delete(key);
  }

  const inflight = inflightHistoricalVotes.get(key);
  if (inflight) return inflight;

  const job = fetchRecentPollVotesForClub(uniqueIds)
    .then((votes) => {
      historicalVoteCache.set(key, { fetchedAt: Date.now(), votes });
      return votes;
    })
    .finally(() => {
      inflightHistoricalVotes.delete(key);
    });

  inflightHistoricalVotes.set(key, job);
  return job;
};
