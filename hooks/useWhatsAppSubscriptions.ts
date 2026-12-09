import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Club, ClubID, Person } from '../types';
import { ClubWhatsAppConfig, PollEvent, PollVote, WhatsAppMemberMapping } from '../types/whatsapp';
import { NotificationAction } from '../store/slices/createNotificationSlice';
import { DEFAULT_KEYWORD_RULES } from '../config/whatsappDefaults';
import { getPollColorToken } from '../services/whatsapp/pollFormatting';
import { buildWhatsAppGroupCatalog, doesPollMatchConfig, getEffectiveLinkedIds, resolveLinkedGroupItems } from '../services/whatsapp/groupCatalog';
import { resolvePollActivityWindow } from '../services/whatsapp/pollScheduleWindow';
import { subscribeToClubWhatsAppConfig } from '../services/whatsapp/whatsappSubscriptions';
import { acquireSharedPollsEvents, acquireSharedWhatsAppMembers, fetchRecentPollVotesForClubCached, refreshSharedWhatsAppFromServer } from '../services/whatsapp/sharedWaSubscriptions';
import { usePollVotesSubscription } from './usePollVotesSubscription';
import { addLog } from '../services/syncService';

interface UseWhatsAppSubscriptionsParams {
  userId?: string;
  activeClub: ClubID | null;
  club?: Club | null;
  people: Person[];
  preferredPollId?: string | null;
  onNotify: (msg: string, type?: 'INFO' | 'SUCCESS' | 'WARN', action?: NotificationAction) => void;
}

export const useWhatsAppSubscriptions = ({ userId, activeClub, club, people, preferredPollId, onNotify }: UseWhatsAppSubscriptionsParams) => {
  const [polls, setPolls] = useState<PollEvent[]>([]);
  const [historicalVotes, setHistoricalVotes] = useState<PollVote[]>([]);
  const [mappings, setMappings] = useState<WhatsAppMemberMapping[]>([]);
  const [clubConfig, setClubConfig] = useState<ClubWhatsAppConfig>({
    clubId: activeClub || '', linkedGroups: [], keywordRules: DEFAULT_KEYWORD_RULES, pollColors: {},
  });
  const [selectedPollId, setSelectedPollId] = useState<string>('');
  const [configReadyClub, setConfigReadyClub] = useState<string | null>(null);
  const [pollsReady, setPollsReady] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const isLoading = Boolean(userId && activeClub) && (!pollsReady || configReadyClub !== activeClub);
  const [retryKey, setRetryKey] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const knownRelevantIdsRef = useRef<Set<string> | null>(null);
  const handleVoteError = useCallback((msg: string) => setError(msg), []);

  useEffect(() => {
    knownRelevantIdsRef.current = null;
    setSelectedPollId('');
    setHistoricalVotes([]);
  }, [activeClub]);

  useEffect(() => {
    const refreshClock = () => { if (document.visibilityState === 'visible') setNowMs(Date.now()); };
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    document.addEventListener('visibilitychange', refreshClock);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refreshClock); };
  }, []);

  const triggerServerRefresh = useCallback(() => {
    setError(null);
    setNowMs(Date.now());
    setRetryKey((k) => k + 1);
    return refreshSharedWhatsAppFromServer(userId);
  }, [userId]);

  useEffect(() => {
    const onRefresh = () => { void triggerServerRefresh(); };
    window.addEventListener('teamplaner:sync-refresh', onRefresh);
    return () => window.removeEventListener('teamplaner:sync-refresh', onRefresh);
  }, [triggerServerRefresh]);

  useEffect(() => {
    if (!userId || !activeClub) { setConfigReadyClub(null); return; }
    setConfigReadyClub(null);
    setError(null);
    return subscribeToClubWhatsAppConfig(activeClub, (cfg) => {
      setClubConfig(cfg);
      setConfigReadyClub(activeClub);
      addLog(`WA config synced for ${activeClub}`, 'WA', { linkedGroups: cfg.linkedGroups.length, linkedGroupIds: cfg.linkedGroupIds?.length || 0 });
    }, (err) => { setError(err.message); setConfigReadyClub(activeClub); });
  }, [userId, activeClub, retryKey]);

  useEffect(() => {
    if (!userId) return;
    return acquireSharedWhatsAppMembers(userId, setMappings, (err) => setError(err.message));
  }, [userId]);

  useEffect(() => {
    if (!userId) { setPollsReady(false); return; }
    setPollsReady(false);
    return acquireSharedPollsEvents(userId, (list) => { setPolls(list); setPollsReady(true); }, (err) => { setError(err.message); setPollsReady(true); });
  }, [userId]);

  const pollColors = clubConfig.pollColors;
  const hiddenPollSet = useMemo(() => new Set(clubConfig.hiddenPollIds || []), [clubConfig.hiddenPollIds]);
  const visiblePolls = useMemo(() => polls.filter((p) => !hiddenPollSet.has(p.pollId)), [polls, hiddenPollSet]);
  const hiddenPolls = useMemo(() => polls.filter((p) => hiddenPollSet.has(p.pollId)), [polls, hiddenPollSet]);

  const groupCatalog = useMemo(() => buildWhatsAppGroupCatalog(polls, mappings, clubConfig), [polls, mappings, clubConfig]);
  const effectiveLinkedGroupIds = useMemo(() => getEffectiveLinkedIds(clubConfig, groupCatalog), [clubConfig, groupCatalog]);
  const linkedGroupItems = useMemo(() => resolveLinkedGroupItems(clubConfig, groupCatalog), [clubConfig, groupCatalog]);
  const groupNameById = useMemo(() => new Map(groupCatalog.filter((g) => g.id).map((g) => [g.id!, g.name])), [groupCatalog]);
  const latestNameByAlias = useMemo(() => {
    const map = new Map<string, string>();
    groupCatalog.forEach((g) => {
      map.set(g.name.trim().toLowerCase(), g.name);
      g.knownAliases.forEach((a) => map.set(a.trim().toLowerCase(), g.name));
    });
    return map;
  }, [groupCatalog]);

  const relevantPolls = useMemo(() => {
    if (!clubConfig.linkedGroups.length && !effectiveLinkedGroupIds.length) return [];
    return visiblePolls
      .filter((p) => doesPollMatchConfig(p, clubConfig, effectiveLinkedGroupIds, groupCatalog))
      .reduce<PollEvent[]>((acc, p) => {
        const win = resolvePollActivityWindow(p, club, nowMs);
        if (win.isExpired) return acc;
        const latestName = (p.groupId ? groupNameById.get(p.groupId) : undefined) || latestNameByAlias.get(p.group.trim().toLowerCase());
        const colorToken = pollColors?.[p.pollId] ? getPollColorToken(p.pollId, pollColors[p.pollId]) : p.colorToken;
        acc.push({
          ...p,
          group: latestName || p.group,
          colorToken,
          displayDate: win.displayDate,
          displayTime: win.displayTime,
          targetIsoDate: win.targetIsoDate,
        });
        return acc;
      }, []);
  }, [visiblePolls, clubConfig, effectiveLinkedGroupIds, groupCatalog, groupNameById, latestNameByAlias, pollColors, club, nowMs]);

  const unmatchedPolls = useMemo(() => {
    const matchedIds = new Set(relevantPolls.map((p) => p.pollId));
    return visiblePolls.filter((p) => !matchedIds.has(p.pollId));
  }, [visiblePolls, relevantPolls]);

  const relevantPollIdsKey = useMemo(() => relevantPolls.map((p) => p.pollId).slice(0, 10).join(','), [relevantPolls]);

  useEffect(() => {
    if (!userId || !relevantPollIdsKey) { setHistoricalVotes([]); return; }
    let cancelled = false;
    fetchRecentPollVotesForClubCached(relevantPollIdsKey.split(','), retryKey > 0).then((allVotes) => {
      if (!cancelled) setHistoricalVotes(allVotes);
    });
    return () => { cancelled = true; };
  }, [userId, relevantPollIdsKey, retryKey]);

  useEffect(() => {
    if (preferredPollId && relevantPolls.some((p) => p.pollId === preferredPollId) && selectedPollId !== preferredPollId) {
      setSelectedPollId(preferredPollId);
    }
  }, [preferredPollId, relevantPolls, selectedPollId]);

  useEffect(() => {
    if (relevantPolls.length === 0) {
      if (selectedPollId) setSelectedPollId('');
      return;
    }
    const prevIds = knownRelevantIdsRef.current;
    const currentIds = new Set(relevantPolls.map((p) => p.pollId));
    if (prevIds && prevIds.size > 0) {
      const newlyArrived = relevantPolls.find((p) => !prevIds.has(p.pollId));
      knownRelevantIdsRef.current = currentIds;
      if (newlyArrived) {
        setSelectedPollId(newlyArrived.pollId);
        onNotify(`זוהה סקר חדש: "${newlyArrived.question}"`, 'INFO', {
          to: `/app/whatsapp?pollId=${encodeURIComponent(newlyArrived.pollId)}`,
          label: 'פתח סקר',
        });
        return;
      }
    } else {
      knownRelevantIdsRef.current = currentIds;
    }

    if (selectedPollId && currentIds.has(selectedPollId)) return;
    const topEntry = relevantPolls[0];
    const activeEntry = clubConfig.activePollId ? relevantPolls.find((p) => p.pollId === clubConfig.activePollId) : undefined;
    const topIsNewerPending = Boolean(topEntry.hasPendingTimestamp && topEntry.createdAtMs === 0);
    if (activeEntry && !topIsNewerPending && activeEntry.createdAtMs >= topEntry.createdAtMs) {
      setSelectedPollId(activeEntry.pollId);
      return;
    }
    setSelectedPollId(topEntry.pollId);
  }, [relevantPolls, clubConfig.activePollId, selectedPollId, onNotify]);

  const { votes, votesLoadedPollId, voteAlerts, setVoteAlerts, recentChangedVoters, setResolvedVotersRef } = usePollVotesSubscription({
    userId, activeClub, selectedPollId, retryKey,
    keywordRules: clubConfig.keywordRules, mappings, people,
    onNotify, onError: handleVoteError,
  });

  return {
    polls, relevantPolls, unmatchedPolls, hiddenPolls, votes, votesLoadedPollId, historicalVotes, mappings, clubConfig,
    selectedPollId, setSelectedPollId, voteAlerts, setVoteAlerts, recentChangedVoters, isLoading, error,
    groupCatalog, effectiveLinkedGroupIds, linkedGroupItems,
    retry: triggerServerRefresh, setResolvedVotersRef,
  };
};
