import { ClubID, Person, Role } from '../types';
import { KeywordRule, PollVote, WhatsAppMemberMapping } from '../types/whatsapp';
import { DEFAULT_KEYWORD_RULES } from '../config/whatsappDefaults';
import { classifySelectedOptions, cleanWhatsAppPhone, sanitizeDocId } from './whatsapp/pollFormatting';
import { getMappingUidForClub } from './whatsapp/pollMatching';
import { getPersonCanonicalPhone } from './whatsapp/personDedup';
import { getMappingCanonicalPhone } from './whatsapp/mappingDedup';
import { promoteClubBaseRole } from './roleStreakService';
import { addLog } from './syncService';

export interface RoleMajoritySummary {
  majorityRole: Role | null;
  memberCount: number;
  volunteerCount: number;
  latestActivityMs: number;
  totalTallied: number;
}

const isVolunteerSide = (role?: Role) => role === Role.VOLUNTEER || role === Role.INSTRUCTOR;

export const collectPersonVoterIds = (
  person: Person,
  mappings: WhatsAppMemberMapping[],
  clubId: ClubID
): Set<string> => {
  const voterIds = new Set<string>();
  const personPhone = getPersonCanonicalPhone(person);

  mappings.forEach((m) => {
    const linkedUid = getMappingUidForClub(m, clubId);
    const mapPhone = getMappingCanonicalPhone(m);
    const waId = `wa_${sanitizeDocId(m.voterId).slice(0, 48)}`;
    if (linkedUid === person.id || waId === person.id || (personPhone && mapPhone && personPhone === mapPhone)) {
      (m.aliasVoterIds || [m.voterId]).forEach((id) => voterIds.add(id));
      voterIds.add(m.voterId);
    }
  });
  return voterIds;
};

export const computeMajorityRoleForPerson = (params: {
  person: Person;
  voterIds: Set<string>;
  historicalVotes: PollVote[];
  keywordRules?: KeywordRule[];
}): RoleMajoritySummary => {
  const { person, voterIds, historicalVotes, keywordRules = [] } = params;
  const rules = keywordRules.length ? keywordRules : DEFAULT_KEYWORD_RULES;
  const personPhone = getPersonCanonicalPhone(person);

  const records = new Map<string, { role: Role; ts: number }>();

  (person.activityHistory || []).forEach((entry) => {
    if (entry.role !== Role.MEMBER && !isVolunteerSide(entry.role)) return;
    const key = entry.pollId ? `poll:${entry.pollId}` : `date:${entry.date}`;
    const ts = Date.parse(entry.recordedAt) || Date.parse(entry.date) || 0;
    const prev = records.get(key);
    if (!prev || ts >= prev.ts) records.set(key, { role: entry.role, ts });
  });

  historicalVotes.forEach((vote) => {
    const votePhone = cleanWhatsAppPhone(vote.phone, vote.voter);
    const waId = `wa_${sanitizeDocId(vote.voter).slice(0, 48)}`;
    const belongs =
      voterIds.has(vote.voter) ||
      waId === person.id ||
      Boolean(personPhone && votePhone && personPhone === votePhone);
    if (!belongs) return;

    const cls = classifySelectedOptions(vote.selectedOptions, rules);
    if (cls.intent !== 'ATTENDING') return;
    if (cls.detectedRole !== Role.MEMBER && !isVolunteerSide(cls.detectedRole)) return;

    const key = `poll:${vote.pollId}`;
    const ts = vote.timestampMs || 0;
    const prev = records.get(key);
    if (!prev || ts >= prev.ts) records.set(key, { role: cls.detectedRole!, ts });
  });

  let memberCount = 0;
  let volunteerCount = 0;
  let instructorCount = 0;
  let latestActivityMs = 0;
  let latestRole: Role | null = null;

  records.forEach(({ role, ts }) => {
    if (ts >= latestActivityMs) {
      latestActivityMs = ts;
      latestRole = role;
    }
    if (role === Role.MEMBER) memberCount++;
    else if (isVolunteerSide(role)) {
      volunteerCount++;
      if (role === Role.INSTRUCTOR) instructorCount++;
    }
  });

  const totalTallied = memberCount + volunteerCount;
  if (totalTallied === 0) {
    return { majorityRole: null, memberCount: 0, volunteerCount: 0, latestActivityMs: 0, totalTallied: 0 };
  }

  let majorityRole: Role | null = null;
  if (memberCount > volunteerCount) {
    majorityRole = Role.MEMBER;
  } else if (volunteerCount > memberCount) {
    majorityRole =
      person.role === Role.INSTRUCTOR || instructorCount > volunteerCount / 2
        ? Role.INSTRUCTOR
        : Role.VOLUNTEER;
  } else if (person.role === Role.UNASSIGNED && latestRole) {
    majorityRole = latestRole;
  }

  return { majorityRole, memberCount, volunteerCount, latestActivityMs, totalTallied };
};

export const syncGeneralClubMajorityRoles = async (params: {
  clubId: ClubID;
  clubPeople: Person[];
  mappings: WhatsAppMemberMapping[];
  historicalVotes: PollVote[];
  keywordRules?: KeywordRule[];
  syncedSigByPerson: Map<string, string>;
}): Promise<void> => {
  const { clubId, clubPeople, mappings, historicalVotes, keywordRules, syncedSigByPerson } = params;

  for (const person of clubPeople) {
    if (person.isWhatsAppGroupOnly || person.role === Role.GUEST) continue;
    const voterIds = collectPersonVoterIds(person, mappings, clubId);
    const result = computeMajorityRoleForPerson({ person, voterIds, historicalVotes, keywordRules });
    if (!result.majorityRole || result.majorityRole === person.role) continue;

    // Respect manual admin override until a newer activity/vote happens after roleUpdatedAt
    const manualTs = person.roleUpdatedAt ? Date.parse(person.roleUpdatedAt) : 0;
    if (person.role !== Role.UNASSIGNED && manualTs > 0 && result.latestActivityMs <= manualTs) {
      continue;
    }

    const sig = `${clubId}:${person.id}:${result.majorityRole}:${result.memberCount}:${result.volunteerCount}`;
    if (syncedSigByPerson.get(person.id) === sig) continue;
    syncedSigByPerson.set(person.id, sig);

    try {
      await promoteClubBaseRole(clubId, person, result.majorityRole);
      addLog(`Auto-classified club role by majority for ${person.name} (${clubId}) -> ${result.majorityRole}`, 'STATE', {
        memberCount: result.memberCount,
        volunteerCount: result.volunteerCount,
      });
    } catch {
      syncedSigByPerson.delete(person.id);
    }
  }
};
