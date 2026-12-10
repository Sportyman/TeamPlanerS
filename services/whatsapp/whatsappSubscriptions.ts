import { db } from '../../firebase';
import { collection, doc, getDocs, getDocsFromServer, onSnapshot, query, Unsubscribe, where } from 'firebase/firestore';
import { ClubID } from '../../types';
import { ClubWhatsAppConfig, PollVote, WhatsAppMemberMapping } from '../../types/whatsapp';
import { DEFAULT_KEYWORD_RULES } from '../../config/whatsappDefaults';
import { extractOptionLabels, toTimestampMs } from './pollFormatting';
import { handleFirestoreError, OperationType } from './firestoreError';
import { addLog } from '../syncService';
import { extractGroupTags, extractWhatsAppContactFields } from './firestorePayloadHelpers';

export { subscribeToPollsEvents, fetchPollsEventsFromServer } from './pollEventsSubscription';

export const subscribeToPollVotes = (
  pollId: string,
  onData: (votes: PollVote[]) => void,
  onError: (err: Error) => void
): Unsubscribe => {
  const path = 'poll_votes';
  const q = query(collection(db, path), where('pollId', '==', pollId));
  return onSnapshot(
    q,
    (snap) => {
      const parsed: PollVote[] = snap.docs.map((d) => {
        const data = d.data();
        const contact = extractWhatsAppContactFields(data);
        return {
          id: d.id,
          pollId: String(data.pollId || pollId),
          voter: String(data.voter || data.voterId || ''),
          pushName: contact.pushName,
          profilePicUrl: contact.profilePicUrl,
          phone: contact.phone,
          selectedOptions: extractOptionLabels(data.selectedOptions),
          timestampMs: Math.max(
            toTimestampMs(data.timestamp),
            toTimestampMs(data.interractedAt),
            toTimestampMs(data.updatedAt),
            toTimestampMs(data.votedAt),
            toTimestampMs(data.createdAt)
          ),
          interractedAtMs: toTimestampMs(data.interractedAt) || undefined,
        };
      });
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
};

const parseWhatsAppMemberDoc = (id: string, data: Record<string, unknown>): WhatsAppMemberMapping => {
  const contact = extractWhatsAppContactFields(data);
  return {
    id,
    voterId: String(data.voterId || id),
    aliasVoterIds: contact.aliasVoterIds,
    pushName: contact.pushName,
    profilePicUrl: contact.profilePicUrl,
    phone: contact.phone,
    groups: extractGroupTags(
      data.groups, data.groupNames, data.groupIds, data.chats,
      data.groupName, data.groupId, data.group, data.groupMap,
      data.groupsMap, data.memberGroups, data.groupJids, data.chatIds, data.chatNames, data.subject
    ),
    uid: (data.uid as string) || undefined,
    clubId: (data.clubId as string) || undefined,
    clubLinks: data.clubLinks && typeof data.clubLinks === 'object' ? (data.clubLinks as WhatsAppMemberMapping['clubLinks']) : undefined,
    matchedBy: (data.matchedBy as WhatsAppMemberMapping['matchedBy']) || undefined,
    updatedAt: (data.updatedAt as string) || undefined,
    updatedBy: (data.updatedBy as string) || undefined,
  };
};

export const fetchWhatsAppMembersFromServer = async (): Promise<WhatsAppMemberMapping[]> => {
  const path = 'whatsapp_members';
  try {
    const snap = await getDocsFromServer(collection(db, path));
    return snap.docs.map((d) => parseWhatsAppMemberDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
};

export const subscribeToWhatsAppMembers = (
  onData: (members: WhatsAppMemberMapping[]) => void,
  onError: (err: Error) => void
): Unsubscribe => {
  const path = 'whatsapp_members';
  return onSnapshot(
    collection(db, path),
    (snap) => onData(snap.docs.map((d) => parseWhatsAppMemberDoc(d.id, d.data()))),
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
};

export const subscribeToClubWhatsAppConfig = (
  clubId: ClubID,
  onData: (config: ClubWhatsAppConfig) => void,
  _onError: (err: Error) => void
): Unsubscribe => {
  const defaultConfig: ClubWhatsAppConfig = {
    clubId,
    linkedGroups: [],
    linkedGroupIds: [],
    linkedGroupMeta: {},
    keywordRules: DEFAULT_KEYWORD_RULES,
    pollColors: {},
    pollRoleOverrides: {},
    hiddenPollIds: [],
  };

  return onSnapshot(
    doc(db, 'clubs', clubId),
    (snap) => {
      const data = snap.exists() ? snap.data() : null;
      const cfg = data?.whatsappConfig;
      if (cfg && typeof cfg === 'object') {
        onData({
          clubId,
          linkedGroups: Array.isArray(cfg.linkedGroups) ? cfg.linkedGroups : [],
          linkedGroupIds: Array.isArray(cfg.linkedGroupIds) ? cfg.linkedGroupIds : [],
          linkedGroupMeta: cfg.linkedGroupMeta && typeof cfg.linkedGroupMeta === 'object' ? cfg.linkedGroupMeta : {},
          keywordRules:
            Array.isArray(cfg.keywordRules) && cfg.keywordRules.length > 0
              ? cfg.keywordRules
              : DEFAULT_KEYWORD_RULES,
          pollColors: cfg.pollColors || {},
          pollRoleOverrides: cfg.pollRoleOverrides && typeof cfg.pollRoleOverrides === 'object' ? cfg.pollRoleOverrides : {},
          hiddenPollIds: Array.isArray(cfg.hiddenPollIds) ? cfg.hiddenPollIds.map(String) : [],
          activePollId: cfg.activePollId || undefined,
          updatedAt: cfg.updatedAt || undefined,
        });
      } else {
        onData(defaultConfig);
      }
    },
    (error) => {
      addLog(`Club WhatsApp config fallback (${clubId}): ${error.message}`, 'WARN');
      onData(defaultConfig);
    }
  );
};

export const fetchRecentPollVotesForClub = async (pollIds: string[]): Promise<PollVote[]> => {
  const uniqueIds = Array.from(new Set(pollIds.filter(Boolean))).slice(0, 10);
  if (uniqueIds.length === 0) return [];
  try {
    const snap = await getDocs(query(collection(db, 'poll_votes'), where('pollId', 'in', uniqueIds)));
    return snap.docs.map((d) => {
      const data = d.data();
      const contact = extractWhatsAppContactFields(data);
      return {
        id: d.id,
        pollId: String(data.pollId || ''),
        voter: String(data.voter || data.voterId || ''),
        pushName: contact.pushName,
        profilePicUrl: contact.profilePicUrl,
        phone: contact.phone,
        selectedOptions: extractOptionLabels(data.selectedOptions),
        timestampMs: Math.max(
          toTimestampMs(data.timestamp),
          toTimestampMs(data.interractedAt),
          toTimestampMs(data.updatedAt),
          toTimestampMs(data.votedAt),
          toTimestampMs(data.createdAt)
        ),
        interractedAtMs: toTimestampMs(data.interractedAt) || undefined,
      };
    });
  } catch {
    return [];
  }
};
