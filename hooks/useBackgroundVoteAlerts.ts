import { useCallback, useEffect, useMemo, useState } from 'react';
import { Club, ClubID, Person } from '../types';
import { ClubWhatsAppConfig, PollEvent, WhatsAppMemberMapping } from '../types/whatsapp';
import { NotificationAction } from '../store/slices/createNotificationSlice';
import { DEFAULT_KEYWORD_RULES } from '../config/whatsappDefaults';
import { buildWhatsAppGroupCatalog, doesPollMatchConfig, getEffectiveLinkedIds } from '../services/whatsapp/groupCatalog';
import { resolvePollActivityWindow } from '../services/whatsapp/pollScheduleWindow';
import { subscribeToClubWhatsAppConfig } from '../services/whatsapp/whatsappSubscriptions';
import { acquireSharedPollsEvents, acquireSharedWhatsAppMembers } from '../services/whatsapp/sharedWaSubscriptions';
import { usePollVotesSubscription } from './usePollVotesSubscription';

interface UseBackgroundVoteAlertsParams {
  enabled: boolean;
  userId?: string;
  activeClub: ClubID | null;
  club?: Club | null;
  people: Person[];
  onNotify: (msg: string, type?: 'INFO' | 'SUCCESS' | 'WARN', action?: NotificationAction) => void;
}

export const useBackgroundVoteAlerts = ({
  enabled,
  userId,
  activeClub,
  club,
  people,
  onNotify,
}: UseBackgroundVoteAlertsParams) => {
  const [polls, setPolls] = useState<PollEvent[]>([]);
  const [mappings, setMappings] = useState<WhatsAppMemberMapping[]>([]);
  const [clubConfig, setClubConfig] = useState<ClubWhatsAppConfig>({
    clubId: activeClub || '',
    linkedGroups: [],
    keywordRules: DEFAULT_KEYWORD_RULES,
    pollColors: {},
  });
  const handleError = useCallback(() => {}, []);

  useEffect(() => {
    if (!enabled || !userId || !activeClub) return;
    return subscribeToClubWhatsAppConfig(activeClub, setClubConfig, handleError);
  }, [enabled, userId, activeClub, handleError]);

  useEffect(() => {
    if (!enabled || !userId) return;
    return acquireSharedWhatsAppMembers(userId, setMappings, handleError);
  }, [enabled, userId, handleError]);

  useEffect(() => {
    if (!enabled || !userId) return;
    return acquireSharedPollsEvents(userId, setPolls, handleError);
  }, [enabled, userId, handleError]);

  const activePollId = useMemo(() => {
    if (!enabled || (!clubConfig.linkedGroups.length && !(clubConfig.linkedGroupIds?.length))) return '';
    const catalog = buildWhatsAppGroupCatalog(polls, mappings, clubConfig);
    const linkedIds = getEffectiveLinkedIds(clubConfig, catalog);
    const hidden = new Set(clubConfig.hiddenPollIds || []);
    const nowMs = Date.now();
    const relevant = polls.filter((p) => {
      if (hidden.has(p.pollId)) return false;
      if (!doesPollMatchConfig(p, clubConfig, linkedIds, catalog)) return false;
      return !resolvePollActivityWindow(p, club, nowMs).isExpired;
    });
    if (relevant.length === 0) return '';
    const active = clubConfig.activePollId ? relevant.find((p) => p.pollId === clubConfig.activePollId) : undefined;
    return active?.pollId || relevant[0].pollId;
  }, [enabled, polls, mappings, clubConfig, club]);

  usePollVotesSubscription({
    userId: enabled ? userId : undefined,
    activeClub,
    selectedPollId: activePollId,
    retryKey: 0,
    keywordRules: clubConfig.keywordRules,
    mappings,
    people,
    onNotify,
    onError: handleError,
  });
};
