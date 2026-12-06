import { ClubID, Gender, Person, Role } from '../../types';
import { KeywordRule, PollOptionClassification, PollVote, ResolvedPollSummary, WhatsAppMemberMapping } from '../../types/whatsapp';
import { DEFAULT_KEYWORD_RULES } from '../../config/whatsappDefaults';
import {
  classifySelectedOptions,
  cleanWhatsAppPhone,
  formatVoterPhoneDisplay,
  isNumericOnlyLabel,
  normalizeName,
  pickPreferredDisplayName,
  sanitizeDocId,
} from './pollFormatting';
import { getMappingUidForClub } from './pollMatching';
import { deduplicateClubPeople, getPersonCanonicalPhone, getPicKey } from './personDedup';
import { getMappingCanonicalPhone } from './mappingDedup';

const isPlaceholderPersonName = (name?: string): boolean => {
  const trimmed = (name || '').trim();
  if (!trimmed) return true;
  if (trimmed === 'משתמש ללא פרופיל' || trimmed.includes('@')) return true;
  return isNumericOnlyLabel(trimmed);
};

const buildHistoricalClassifications = (
  votes: PollVote[],
  rules: KeywordRule[]
): Map<string, PollOptionClassification> => {
  const latestByVoter = new Map<string, PollVote>();
  votes.forEach((v) => {
    const prev = latestByVoter.get(v.voter);
    if (!prev || v.timestampMs >= prev.timestampMs) latestByVoter.set(v.voter, v);
  });
  const map = new Map<string, PollOptionClassification>();
  latestByVoter.forEach((v, voterId) => {
    const cls = classifySelectedOptions(v.selectedOptions, rules.length ? rules : DEFAULT_KEYWORD_RULES);
    if (cls.detectedRole) map.set(voterId, cls);
  });
  return map;
};

export const mergeClubRosterWithWhatsApp = (params: {
  clubId: ClubID | null;
  clubPeople: Person[];
  mappings: WhatsAppMemberMapping[];
  summary: ResolvedPollSummary | null;
  historicalVotes?: PollVote[];
  keywordRules?: KeywordRule[];
  usesSkippers?: boolean;
}): Person[] => {
  const { clubId, clubPeople, mappings, summary, historicalVotes = [], keywordRules = [], usesSkippers = true } = params;
  const { people: uniqueClubPeople, aliasToKeepId } = deduplicateClubPeople(clubPeople);
  if (!clubId) return uniqueClubPeople;

  const historicalClass = buildHistoricalClassifications(historicalVotes, keywordRules);
  const mappingByLinkedUid = new Map<string, WhatsAppMemberMapping>();
  const mappingByPhone = new Map<string, WhatsAppMemberMapping>();
  const mappingByPic = new Map<string, WhatsAppMemberMapping>();
  const nameCounts = new Map<string, number>();
  const mappingByUniqueName = new Map<string, WhatsAppMemberMapping>();

  mappings.forEach((m) => {
    const linkedUid = getMappingUidForClub(m, clubId);
    const resolvedUid = linkedUid ? (aliasToKeepId.get(linkedUid) || linkedUid) : undefined;
    if (resolvedUid && !mappingByLinkedUid.has(resolvedUid)) mappingByLinkedUid.set(resolvedUid, m);
    const norm = getMappingCanonicalPhone(m);
    if (norm && !mappingByPhone.has(norm)) mappingByPhone.set(norm, m);
    const pic = getPicKey(m.profilePicUrl);
    if (pic && !mappingByPic.has(pic)) mappingByPic.set(pic, m);
    const normPush = normalizeName(m.pushName);
    if (normPush.length >= 3) {
      nameCounts.set(normPush, (nameCounts.get(normPush) || 0) + 1);
    }
  });
  mappings.forEach((m) => {
    const normPush = normalizeName(m.pushName);
    if (normPush.length >= 3 && normPush.includes(' ') && nameCounts.get(normPush) === 1) {
      mappingByUniqueName.set(normPush, m);
    }
  });

  const voteByPersonId = new Map<string, NonNullable<ResolvedPollSummary['voters']>[number]>();
  (summary?.voters || []).forEach((v) => {
    if (v.person?.id) {
      const resolvedId = aliasToKeepId.get(v.person.id) || v.person.id;
      if (!voteByPersonId.has(resolvedId)) voteByPersonId.set(resolvedId, v);
    }
  });

  const existingIds = new Set(uniqueClubPeople.map((p) => p.id));
  aliasToKeepId.forEach((_, rawId) => existingIds.add(rawId));
  const existingPhones = new Set(uniqueClubPeople.map((p) => getPersonCanonicalPhone(p)).filter(Boolean) as string[]);
  const existingNames = new Set(uniqueClubPeople.map((p) => normalizeName(p.name)).filter((n) => n.length >= 3));
  const existingPics = new Set(uniqueClubPeople.map((p) => getPicKey(p.photoURL)).filter(Boolean));

  const enrichedPeople: Person[] = uniqueClubPeople.map((person) => {
    const normPhone = getPersonCanonicalPhone(person);
    const picKey = getPicKey(person.photoURL);
    const normPersonName = normalizeName(person.name);
    const nameCandidate = normPersonName ? mappingByUniqueName.get(normPersonName) : undefined;
    const nameCandPhone = nameCandidate ? getMappingCanonicalPhone(nameCandidate) : undefined;
    const matchedMapping = mappingByLinkedUid.get(person.id)
      || (normPhone ? mappingByPhone.get(normPhone) : undefined)
      || (picKey ? mappingByPic.get(picKey) : undefined)
      || (nameCandidate && (!normPhone || !nameCandPhone || normPhone === nameCandPhone) ? nameCandidate : undefined);
    const matchedVote = voteByPersonId.get(person.id);
    const status = summary?.personStatusMap[person.id];
    const aliases = matchedMapping?.aliasVoterIds || (matchedMapping ? [matchedMapping.voterId] : []);
    const hist = aliases.map((id) => historicalClass.get(id)).find(Boolean);
    const freshWaPhoto = matchedMapping?.profilePicUrl || matchedVote?.profilePicUrl;
    const hasWhatsAppHostedPhoto = Boolean(person.photoURL && person.photoURL.includes('pps.whatsapp.net'));
    const resolvedPhoto = (!person.photoURL || hasWhatsAppHostedPhoto)
      ? (freshWaPhoto || person.photoURL)
      : person.photoURL;
    const resolvedPhone =
      normPhone
      || cleanWhatsAppPhone(person.phone)
      || cleanWhatsAppPhone(matchedMapping?.phone, matchedMapping?.voterId)
      || cleanWhatsAppPhone(matchedVote?.phone, matchedVote?.voterId)
      || person.phone;
    const resolvedName = isPlaceholderPersonName(person.name)
      ? (pickPreferredDisplayName([matchedVote?.displayName, matchedMapping?.pushName, person.name]) || person.name)
      : person.name;
    const sessionPollRole = status?.intent === 'ATTENDING' && status.pollRole && status.pollRole !== Role.UNASSIGNED
      ? status.pollRole
      : undefined;
    const inferredRole = sessionPollRole
      || (person.role === Role.UNASSIGNED ? (status?.pollRole || hist?.detectedRole || Role.UNASSIGNED) : person.role);

    return {
      ...person,
      name: resolvedName,
      phone: resolvedPhone,
      role: inferredRole,
      photoURL: resolvedPhoto,
      isSkipper: usesSkippers ? Boolean(person.isSkipper || (status?.intent === 'ATTENDING' && status.detectedIsSkipper) || (person.role === Role.UNASSIGNED && hist?.detectedIsSkipper)) : false,
      tags: Array.from(new Set([...(person.tags || []), ...((status?.intent === 'ATTENDING' && status.detectedTags) || []), ...(person.role === Role.UNASSIGNED && hist?.detectedTags ? hist.detectedTags : [])])),
    };
  });

  const voteByVoterId = new Map((summary?.voters || []).map((v) => [v.voterId, v]));
  const virtualMembers: Person[] = [];

  mappings.forEach((m) => {
    const linkedUid = getMappingUidForClub(m, clubId);
    if (linkedUid && existingIds.has(linkedUid)) return;
    const normPhone = getMappingCanonicalPhone(m) || '';
    if (normPhone && existingPhones.has(normPhone)) return;
    const aliases = m.aliasVoterIds || [m.voterId];
    if (aliases.some((id) => existingIds.has(`wa_${sanitizeDocId(id).slice(0, 48)}`))) return;
    const picKey = getPicKey(m.profilePicUrl);
    if (picKey && existingPics.has(picKey) && !normPhone) return;
    const normPush = normalizeName(m.pushName);
    if (normPush.length >= 3 && existingNames.has(normPush) && !normPhone) return;

    const deterministicId = `wa_${sanitizeDocId(m.voterId).slice(0, 48)}`;
    existingIds.add(deterministicId);
    aliases.forEach((id) => existingIds.add(`wa_${sanitizeDocId(id).slice(0, 48)}`));
    if (normPhone) existingPhones.add(normPhone);
    if (picKey) existingPics.add(picKey);
    if (normPush.length >= 3) existingNames.add(normPush);

    const vote = aliases.map((id) => voteByVoterId.get(id)).find(Boolean);
    const hist = aliases.map((id) => historicalClass.get(id)).find(Boolean);
    const displayName = pickPreferredDisplayName([m.pushName, vote?.displayName])
      || normPhone
      || formatVoterPhoneDisplay(m.phone, m.voterId);
    const detectedRole = vote?.pollRole || hist?.detectedRole || Role.UNASSIGNED;

    virtualMembers.push({
      id: deterministicId, clubId, name: displayName, gender: Gender.MALE, role: detectedRole,
      rank: detectedRole === Role.INSTRUCTOR ? 5 : detectedRole === Role.VOLUNTEER ? 4 : 3,
      isSkipper: usesSkippers ? Boolean(vote?.detectedIsSkipper || hist?.detectedIsSkipper) : false,
      phone: normPhone, photoURL: m.profilePicUrl || vote?.profilePicUrl, attendanceCount: 0,
      tags: Array.from(new Set(['קבוצת וואטסאפ', ...(vote?.detectedTags || hist?.detectedTags || [])])),
      isWhatsAppGroupOnly: true,
    });
  });

  (summary?.voters || []).forEach((v) => {
    if (v.person && existingIds.has(v.person.id)) return;
    const deterministicId = `wa_${sanitizeDocId(v.voterId).slice(0, 48)}`;
    if (existingIds.has(deterministicId)) return;
    const normPhone = cleanWhatsAppPhone(v.phone, v.voterId) || '';
    if (normPhone && existingPhones.has(normPhone)) return;

    existingIds.add(deterministicId);
    if (normPhone) existingPhones.add(normPhone);
    const detectedRole = v.effectiveRole !== Role.UNASSIGNED ? v.effectiveRole : (v.pollRole || Role.UNASSIGNED);
    virtualMembers.push({
      id: deterministicId, clubId, name: v.displayName, gender: Gender.MALE, role: detectedRole,
      rank: detectedRole === Role.INSTRUCTOR ? 5 : detectedRole === Role.VOLUNTEER ? 4 : 3,
      isSkipper: usesSkippers ? Boolean(v.detectedIsSkipper) : false,
      phone: normPhone, photoURL: v.profilePicUrl, attendanceCount: 0,
      tags: Array.from(new Set(['קבוצת וואטסאפ', ...(v.detectedTags || [])])),
      isWhatsAppGroupOnly: true,
    });
  });

  return [...enrichedPeople, ...virtualMembers];
};

export const sortAttendancePeople = (people: Person[]): Person[] => {
  return [...people].sort((a, b) => {
    const countDiff = (b.attendanceCount || 0) - (a.attendanceCount || 0);
    if (countDiff !== 0) return countDiff;
    return a.name.localeCompare(b.name, 'he');
  });
};
