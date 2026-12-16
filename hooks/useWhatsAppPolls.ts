import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { useAppStore } from '../store';
import { Person, Role } from '../types';
import { MatchCandidate, PollManageActions, ResolvedVoter, VoteChangeAlert, WhatsAppMemberMapping } from '../types/whatsapp';
import { resolvePollSummary } from '../services/whatsapp/pollResolver';
import { cleanWhatsAppPhone, isNumericOnlyLabel } from '../services/whatsapp/pollFormatting';
import { addLog } from '../services/syncService';
import { findAutoSyncCandidates, getMappingUidForClub, mappingBelongsToClub } from '../services/whatsapp/pollMatching';
import { mergeClubRosterWithWhatsApp } from '../services/whatsapp/rosterMerge';
import { deduplicateWhatsAppMappings, enrichVoteAlertsWithContacts } from '../services/whatsapp/mappingDedup';
import { runClubDuplicateCleanup } from '../services/whatsapp/clubDedupSync';
import {
  buildPollSyncSignature, clearDeletedPollAttendance, reconcileInitialPollAttendance, recordSyncedPollAttendance,
} from '../services/whatsapp/pollAttendanceSync';
import { autoLinkPhoneMatches, createClubGuestFromVoter, importWhatsAppRosterToClub, saveClubWhatsAppConfig, saveWhatsAppMemberMapping, unlinkWhatsAppMember, updateClubPersonRole } from '../services/whatsapp/whatsappMutations';
import { useWhatsAppSubscriptions } from './useWhatsAppSubscriptions';
import { useWhatsAppGroupConfigActions } from './useWhatsAppGroupConfigActions';
import { usePollDeleteActions } from './usePollDeleteActions';
import { useSmartRoleLifecycle } from './useSmartRoleLifecycle';
import { getClubCapabilities } from '../services/clubCapabilitiesService';
import { autoAddNewPollVotersToClub, enrichExistingClubMembersFromPoll } from '../services/whatsapp/pollVoterAutoAdd';

const autoCheckedPollByClub = new Map<string, string>();

export const useWhatsAppPolls = () => {
  const [searchParams] = useSearchParams();
  const {
    user, activeClub, clubs, clubSettings, people, sessions, isInitialLoading,
    setBulkAttendance, syncLiveSessionRoster, clearStalePollTeams, setPeople, addNotification,
    addVoteAlerts, dismissVoteAlert, clearVoteAlerts,
  } = useAppStore(useShallow((s) => ({
    user: s.user,
    activeClub: s.activeClub,
    clubs: s.clubs,
    clubSettings: s.clubSettings,
    people: s.people,
    sessions: s.sessions,
    isInitialLoading: s.isInitialLoading,
    setBulkAttendance: s.setBulkAttendance,
    syncLiveSessionRoster: s.syncLiveSessionRoster,
    clearStalePollTeams: s.clearStalePollTeams,
    setPeople: s.setPeople,
    addNotification: s.addNotification,
    addVoteAlerts: s.addVoteAlerts,
    dismissVoteAlert: s.dismissVoteAlert,
    clearVoteAlerts: s.clearVoteAlerts,
  })));
  const activeClubObj = useMemo(() => (activeClub ? clubs.find((c) => c.id === activeClub) || null : null), [clubs, activeClub]);
  const clubCapabilities = useMemo(() => getClubCapabilities(activeClubObj || (activeClub ? { id: activeClub, label: '' } : null), activeClub ? clubSettings[activeClub]?.boatDefinitions : undefined), [activeClubObj, clubSettings, activeClub]);
  const usesSkippers = clubCapabilities.usesSkippers;
  const clubPeople = useMemo(() => people.filter((p) => p.clubId === activeClub), [people, activeClub]);
  const {
    polls, relevantPolls, expiredPolls, unmatchedPolls, hiddenPolls, votes, votesLoadedPollId, historicalVotes, mappings, clubConfig, selectedPollId,
    setSelectedPollId, voteAlerts: rawVoteAlerts, recentChangedVoters, isLoading, error,
    groupCatalog, effectiveLinkedGroupIds, linkedGroupItems, retry, setResolvedVotersRef,
  } = useWhatsAppSubscriptions({ userId: user?.uid, activeClub, club: activeClubObj, people: clubPeople, preferredPollId: searchParams.get('pollId'), onNotify: addNotification });

  const attemptedAutoLinkRef = useRef<Set<string>>(new Set());
  const attemptedAutoAddRef = useRef<Set<string>>(new Set());
  const profilePhotos = useMemo(() => Object.fromEntries(clubPeople.filter((p) => p.photoURL).map((p) => [p.id, p.photoURL!])), [clubPeople]);

  const activePoll = useMemo(() => relevantPolls.find((p) => p.pollId === selectedPollId) || null, [relevantPolls, selectedPollId]);
  const dedupedMappings = useMemo(() => deduplicateWhatsAppMappings(mappings, activeClub || undefined), [mappings, activeClub]);

  const clubMappings = useMemo(() => {
    if (!activeClub) return [];
    const pollVoters = new Set(votes.map((v) => v.voter));
    const pollPhones = new Set(votes.map((v) => cleanWhatsAppPhone(v.phone, v.voter)).filter((p): p is string => Boolean(p)));
    if (!clubConfig.linkedGroups.length && !effectiveLinkedGroupIds.length) {
      return dedupedMappings.filter((m) => {
        const phone = cleanWhatsAppPhone(m.phone, m.voterId);
        return Boolean(getMappingUidForClub(m, activeClub)) || (m.aliasVoterIds || [m.voterId]).some((id) => pollVoters.has(id)) || Boolean(phone && pollPhones.has(phone));
      });
    }
    return dedupedMappings.filter((m) => mappingBelongsToClub(m, activeClub, clubConfig.linkedGroups, pollVoters, effectiveLinkedGroupIds, pollPhones));
  }, [dedupedMappings, activeClub, clubConfig.linkedGroups, effectiveLinkedGroupIds, votes]);

  const baseUnifiedPeople = useMemo(() => mergeClubRosterWithWhatsApp({
    clubId: activeClub, clubPeople, mappings: clubMappings, summary: null, historicalVotes, keywordRules: clubConfig.keywordRules, usesSkippers,
  }), [activeClub, clubPeople, clubMappings, historicalVotes, clubConfig.keywordRules, usesSkippers]);

  const summary = useMemo(() => activePoll ? resolvePollSummary({
    poll: activePoll, votes, mappings: clubMappings, people: baseUnifiedPeople, profilePhotos, config: clubConfig, recentlyChangedVoterIds: recentChangedVoters,
  }) : null, [activePoll, votes, clubMappings, baseUnifiedPeople, profilePhotos, clubConfig, recentChangedVoters]);

  const effectiveClubPeople = useMemo(() => mergeClubRosterWithWhatsApp({
    clubId: activeClub, clubPeople, mappings: clubMappings, summary, historicalVotes, keywordRules: clubConfig.keywordRules, usesSkippers,
  }), [activeClub, clubPeople, clubMappings, summary, historicalVotes, clubConfig.keywordRules, usesSkippers]);

  const relevantPollIds = useMemo(() => new Set(relevantPolls.map((p) => p.pollId)), [relevantPolls]);
  const activeRawVoteAlerts = useMemo(() => (isLoading ? [] : rawVoteAlerts.filter((a) => relevantPollIds.has(a.pollId))), [isLoading, rawVoteAlerts, relevantPollIds]);
  const voteAlerts = useMemo(() => enrichVoteAlertsWithContacts(activeRawVoteAlerts, clubMappings, effectiveClubPeople), [activeRawVoteAlerts, clubMappings, effectiveClubPeople]);
  const syncCandidates = useMemo(() => findAutoSyncCandidates(clubMappings, clubPeople, activeClub || undefined), [clubMappings, clubPeople, activeClub]);
  const lastLogSigRef = useRef<string>('');
  useEffect(() => {
    if (!summary) return;
    const meta = { voters: summary.voters.length, attending: summary.counts.totalAttending, unmappedAttending: summary.counts.unmappedAttending, clubMappings: clubMappings.length, effectivePeople: effectiveClubPeople.length, missingPic: summary.voters.filter((v) => !v.profilePicUrl).length, numericNames: summary.voters.filter((v) => isNumericOnlyLabel(v.displayName)).length };
    const sig = `${summary.poll.pollId}:${meta.voters}:${meta.unmappedAttending}:${meta.clubMappings}:${meta.effectivePeople}:${meta.missingPic}:${meta.numericNames}`;
    if (lastLogSigRef.current === sig) return;
    lastLogSigRef.current = sig;
    addLog(`Poll resolved (${summary.poll.pollId})`, 'WA', meta);
  }, [summary, clubMappings.length, effectiveClubPeople.length]);
  useEffect(() => { setResolvedVotersRef(summary?.voters || []); }, [summary, setResolvedVotersRef]);

  useEffect(() => {
    if (!activeClub || isLoading || isInitialLoading) return;
    rawVoteAlerts.forEach((a) => { if (!relevantPollIds.has(a.pollId)) dismissVoteAlert(activeClub, a.id); });
    const currentIds = sessions[activeClub]?.presentPersonIds || [];
    if (relevantPolls.length === 0) {
      autoCheckedPollByClub.delete(activeClub);
      const cleared = clearDeletedPollAttendance(activeClub, currentIds);
      if (cleared) {
        setBulkAttendance(cleared, 'סנכרון סקרים', false);
        if (cleared.length === 0) clearStalePollTeams(activeClub);
      } else if (currentIds.length === 0 && (sessions[activeClub]?.teams?.length || 0) > 0) {
        clearStalePollTeams(activeClub);
      }
      return;
    }
    if (!selectedPollId || !summary || summary.poll.pollId !== selectedPollId || votesLoadedPollId !== selectedPollId) return;
    const sig = buildPollSyncSignature(selectedPollId, summary);
    if (autoCheckedPollByClub.get(activeClub) === sig) return;
    autoCheckedPollByClub.set(activeClub, sig);
    const { nextIds, addedCount, addedPersonIds, hadPriorSync } = reconcileInitialPollAttendance(activeClub, summary, currentIds, sig);
    const effectiveIds = nextIds || currentIds;
    const hasExistingTeams = (sessions[activeClub]?.teams?.length || 0) > 0;
    if (nextIds) {
      setBulkAttendance(nextIds, recentChangedVoters.size > 0 ? 'עדכון חי מסקר וואטסאפ' : 'טעינת נוכחות מהסקר', false);
      if (addedCount > 0) {
        addNotification(`סומנו אוטומטית ${summary.attendingPersonIds.length} משתתפים מהסקר`, 'INFO', { to: '/app?step=1', label: 'למסך נוכחות' }, { dedupeKey: `poll-sync:${activeClub}:${sig}` });
        if (hadPriorSync || hasExistingTeams) {
          const addedSet = new Set(addedPersonIds);
          const nowIso = new Date().toISOString();
          const initialAlerts: VoteChangeAlert[] = summary.voters
            .filter((v) => v.person?.id && addedSet.has(v.person.id))
            .map((v) => ({
              id: `poll:${selectedPollId}:${v.voterId}:${v.person!.id}`,
              pollId: selectedPollId,
              voterId: v.voterId,
              displayName: v.displayName,
              profilePicUrl: v.profilePicUrl,
              personId: v.person!.id,
              previousOptions: [],
              newOptions: v.selectedOptions || [],
              previousIntent: 'UNVOTED',
              newIntent: 'ATTENDING',
              newRole: v.pollRole,
              detectedAt: nowIso,
            }));
          if (initialAlerts.length > 0) addVoteAlerts(activeClub, initialAlerts);
        }
      }
    }
    if (hasExistingTeams) syncLiveSessionRoster(effectiveClubPeople, effectiveIds, clubCapabilities);
  }, [activeClub, isLoading, isInitialLoading, relevantPolls.length, relevantPollIds, rawVoteAlerts, dismissVoteAlert, selectedPollId, votesLoadedPollId, summary, effectiveClubPeople, clubCapabilities, sessions, setBulkAttendance, clearStalePollTeams, syncLiveSessionRoster, addNotification, addVoteAlerts, recentChangedVoters]);

  useEffect(() => {
    if (!activeClub || isLoading || isInitialLoading) return;
    if (relevantPolls.length > 0 && (!selectedPollId || votesLoadedPollId !== selectedPollId)) return;
    if ((useAppStore.getState().sessions[activeClub]?.teams?.length || 0) === 0) return;
    syncLiveSessionRoster(effectiveClubPeople, undefined, clubCapabilities);
  }, [activeClub, isLoading, isInitialLoading, relevantPolls.length, selectedPollId, votesLoadedPollId, effectiveClubPeople, clubCapabilities, syncLiveSessionRoster]);

  useEffect(() => {
    if (!activeClub || !user) return;
    const phoneMatches = syncCandidates.filter((c) => c.confidence === 'PHONE_EXACT' && !attemptedAutoLinkRef.current.has(`${activeClub}:${c.mapping.voterId}:${c.person.id}`));
    if (phoneMatches.length === 0) return;
    phoneMatches.forEach((c) => attemptedAutoLinkRef.current.add(`${activeClub}:${c.mapping.voterId}:${c.person.id}`));
    autoLinkPhoneMatches(phoneMatches, activeClub, user.email || user.uid).then((count) => {
      if (count > 0) addNotification(`סונכרנו אוטומטית ${count} חברים לפי טלפון וואטסאפ`, 'SUCCESS', { to: '/app/whatsapp?tab=MAPPING', label: 'לשיוך מצביעים' }, { dedupeKey: `autolink:${activeClub}:${count}` });
    }).catch(() => {});
  }, [activeClub, user, syncCandidates, addNotification]);

  useEffect(() => {
    if (!activeClub || !user || clubPeople.length < 2) return;
    runClubDuplicateCleanup({
      clubId: activeClub, clubPeople, allPeople: useAppStore.getState().people,
      mappings: clubMappings, attemptedSet: attemptedAutoLinkRef.current, updatedBy: user.email || user.uid,
    }).then((next) => { if (next) setPeople(next); }).catch(() => {});
  }, [activeClub, user, clubPeople, clubMappings, setPeople]);

  useEffect(() => {
    if (!activeClub || !user) return;
    if ((!summary || summary.voters.length === 0) && clubMappings.length === 0) return;
    let cancelled = false;
    Promise.all([
      summary && summary.voters.length > 0
        ? autoAddNewPollVotersToClub({
            clubId: activeClub,
            voters: summary.voters,
            clubPeople,
            usesSkippers,
            updatedBy: user.email || user.uid,
            attemptedKeys: attemptedAutoAddRef.current,
          })
        : Promise.resolve([]),
      enrichExistingClubMembersFromPoll({
        clubId: activeClub,
        voters: summary?.voters || [],
        mappings: clubMappings,
        clubPeople,
        attemptedKeys: attemptedAutoAddRef.current,
      }),
    ]).then(([created, enriched]) => {
      if (cancelled || (created.length === 0 && enriched.length === 0)) return;
      const latestPeople = useAppStore.getState().people;
      const enrichedById = new Map(enriched.map((p) => [`${p.clubId}:${p.id}`, p]));
      const merged = latestPeople.map((p) => enrichedById.get(`${p.clubId}:${p.id}`) || p);
      const existingKeys = new Set(merged.map((p) => `${p.clubId}:${p.id}`));
      const toAppend = created.filter((p) => !existingKeys.has(`${p.clubId}:${p.id}`));
      if (enriched.length > 0 || toAppend.length > 0) {
        setPeople([...merged, ...toAppend]);
      }
      if (created.length > 0) {
        addNotification(
          created.length === 1
            ? `נוסף משתתף חדש למאגר החוג מהסקר: ${created[0].name}`
            : `נוספו ${created.length} משתתפים חדשים למאגר החוג מהסקר`,
          'INFO',
          undefined,
          { dedupeKey: `auto-add:${activeClub}:${created.map((p) => p.id).sort().join(',')}` }
        );
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [activeClub, user, summary, clubMappings, clubPeople, usesSkippers, setPeople, addNotification]);

  const availableGroups = useMemo(() => groupCatalog.map((g) => g.name), [groupCatalog]);
  const { linkClubGroup, unlinkClubGroup, saveConfig, setPollColor } = useWhatsAppGroupConfigActions({ activeClub, userId: user?.uid, isLoading, clubConfig, groupCatalog, onNotify: addNotification });
  const { hidePollsFromSite, restoreHiddenPolls, deletePollsPermanently } = usePollDeleteActions({ activeClub, clubConfig, onNotify: addNotification });
  const { roleSuggestions, acceptRoleSuggestion, dismissRoleSuggestion } = useSmartRoleLifecycle({
    activeClub,
    clubPeople,
    summary,
    mappings: clubMappings,
    historicalVotes,
    keywordRules: clubConfig.keywordRules,
    usesSkippers,
    onNotify: addNotification,
  });

  const updateMemberRole = useCallback(async (person: Person, nextRole: Role, nextIsSkipper?: boolean, nextTags?: string[], nextPreferredBoatType?: string, nextName?: string) => {
    if (!activeClub) return;
    const cleanName = nextName?.trim();
    const basePerson = clubPeople.find((p) => p.id === person.id);
    const keepBaseRole = Boolean(activePoll && basePerson && !basePerson.isWhatsAppGroupOnly && basePerson.role !== Role.UNASSIGNED);
    const savedRole = keepBaseRole ? basePerson!.role : nextRole;
    if (!keepBaseRole || nextIsSkipper !== undefined || nextTags !== undefined || nextPreferredBoatType !== undefined || (cleanName && cleanName !== (basePerson?.name || person.name))) {
      const patched: Person = {
        ...(basePerson || person),
        isWhatsAppGroupOnly: false,
        needsManagerReview: false,
        managerReviewedAt: (basePerson || person).managerReviewedAt || new Date().toISOString(),
        ...(cleanName ? { name: cleanName } : {}),
        ...(nextTags !== undefined ? { tags: nextTags } : {}),
      };
      const updated = await updateClubPersonRole(activeClub, patched, savedRole, nextIsSkipper, nextPreferredBoatType);
      const exists = people.some((p) => p.id === updated.id && p.clubId === activeClub);
      setPeople(exists ? people.map((p) => (p.id === updated.id && p.clubId === activeClub ? updated : p)) : [...people, updated]);
    }
    if (activePoll) {
      const prevOverrides = clubConfig.pollRoleOverrides || {};
      const nextPollMap = { ...(prevOverrides[activePoll.pollId] || {}), [person.id]: { role: nextRole, updatedAtMs: Date.now() } };
      await saveClubWhatsAppConfig({ ...clubConfig, clubId: activeClub, pollRoleOverrides: { ...prevOverrides, [activePoll.pollId]: nextPollMap } }).catch(() => {});
    }
    addNotification(`עודכן עבור ${cleanName || person.name}${keepBaseRole && nextRole !== savedRole ? ' (לסקר הנוכחי בלבד)' : ''}`, 'SUCCESS');
  }, [activeClub, activePoll, clubConfig, clubPeople, people, setPeople, addNotification]);

  const applyPollAttendance = useCallback((mode: 'REPLACE' | 'MERGE') => {
    if (!activeClub || !summary) return 0;
    const currentIds = sessions[activeClub]?.presentPersonIds || [];
    const nextIds = mode === 'REPLACE' ? summary.attendingPersonIds : Array.from(new Set([...currentIds, ...summary.attendingPersonIds]));
    recordSyncedPollAttendance(activeClub, summary.poll.pollId, summary.attendingPersonIds, buildPollSyncSignature(summary.poll.pollId, summary));
    setBulkAttendance(nextIds, 'טעינת נוכחות מהסקר');
    if ((sessions[activeClub]?.teams?.length || 0) > 0) syncLiveSessionRoster(effectiveClubPeople, nextIds, clubCapabilities);
    addNotification(`נטענו ${summary.attendingPersonIds.length} משתתפים מאושרים מהסקר`, 'SUCCESS', { to: '/app?step=1', label: 'למסך נוכחות' });
    return summary.attendingPersonIds.length;
  }, [activeClub, summary, effectiveClubPeople, clubCapabilities, sessions, setBulkAttendance, syncLiveSessionRoster, addNotification]);

  const linkVoterToPerson = useCallback(async (voter: ResolvedVoter, personId: string) => {
    if (!activeClub) return;
    const pushName = !isNumericOnlyLabel(voter.displayName) ? voter.displayName : clubPeople.find((p) => p.id === personId)?.name;
    await saveWhatsAppMemberMapping({ voterId: voter.voterId, pushName, profilePicUrl: voter.profilePicUrl, phone: voter.phone, uid: personId, clubId: activeClub, matchedBy: 'MANUAL', updatedBy: user?.email || user?.uid });
    addNotification(`שויך מצביע (${pushName || voter.displayName}) לחבר בחוג`, 'SUCCESS');
  }, [activeClub, clubPeople, user, addNotification]);

  const confirmSyncCandidate = useCallback(async (candidate: MatchCandidate, roleOverride?: Role) => {
    if (!activeClub) return;
    if (roleOverride && roleOverride !== candidate.person.role) await updateMemberRole(candidate.person, roleOverride);
    await autoLinkPhoneMatches([candidate], activeClub, user?.email || user?.uid);
    addNotification(`אומת סנכרון: ${candidate.person.name}`, 'SUCCESS');
  }, [activeClub, user, updateMemberRole, addNotification]);

  const importRosterMembers = useCallback(async (entries: Array<{ mapping: WhatsAppMemberMapping; role: Role; isSkipper?: boolean }>) => {
    if (!activeClub || entries.length === 0) return 0;
    const created = await importWhatsAppRosterToClub(activeClub, entries, user?.email || user?.uid);
    addNotification(`יובאו ${created.length} חברים מקבוצת הוואטסאפ למאגר החוג`, 'SUCCESS');
    return created.length;
  }, [activeClub, user, addNotification]);

  const unlinkVoter = useCallback(async (voterId: string) => { await unlinkWhatsAppMember(voterId, activeClub || undefined); addNotification('השיוך הוסר מהחוג הנוכחי', 'INFO'); }, [activeClub, addNotification]);

  const addGuestFromVoter = useCallback(async (voter: ResolvedVoter, persistToClub: boolean) => {
    if (!activeClub) return null;
    const guest: Person = await createClubGuestFromVoter({ clubId: activeClub, voterId: voter.voterId, displayName: voter.displayName, phone: voter.phone, profilePicUrl: voter.profilePicUrl, persistToClub, updatedBy: user?.email || user?.uid });
    if (!persistToClub) setPeople([...people, guest]);
    const currentIds = sessions[activeClub]?.presentPersonIds || [];
    setBulkAttendance(Array.from(new Set([...currentIds, guest.id])), `הוספת אורח: ${guest.name}`);
    addNotification(`נוסף כאורח לאימון: ${guest.name}`, 'SUCCESS');
    return guest;
  }, [activeClub, user, people, sessions, setPeople, setBulkAttendance, addNotification]);

  const pollManageActions = useMemo<PollManageActions>(() => ({ polls: relevantPolls, expiredPolls, unmatchedPolls, hiddenPolls, onHidePolls: hidePollsFromSite, onRestorePolls: restoreHiddenPolls, onDeletePollsPermanent: deletePollsPermanently }), [relevantPolls, expiredPolls, unmatchedPolls, hiddenPolls, hidePollsFromSite, restoreHiddenPolls, deletePollsPermanently]);

  return {
    polls: relevantPolls, unmatchedPolls, hiddenPolls, allPollsCount: polls.length, activePoll, selectedPollId, setSelectedPollId, summary,
    clubConfig, clubPeople, generalClubPeople: baseUnifiedPeople, effectiveClubPeople, mappings: clubMappings, syncCandidates, availableGroups, groupCatalog, linkedGroupItems, voteAlerts,
    dismissAlert: useCallback((id: string) => { if (activeClub) dismissVoteAlert(activeClub, id); }, [activeClub, dismissVoteAlert]),
    clearAlerts: useCallback(() => { if (activeClub) clearVoteAlerts(activeClub); }, [activeClub, clearVoteAlerts]),
    isLoading, error, retry, applyPollAttendance, linkVoterToPerson, confirmSyncCandidate, importRosterMembers, unlinkVoter,
    addGuestFromVoter, saveConfig, setPollColor, linkClubGroup, unlinkClubGroup, updateMemberRole, pollManageActions,
    roleSuggestions, acceptRoleSuggestion, dismissRoleSuggestion,
  };
};
