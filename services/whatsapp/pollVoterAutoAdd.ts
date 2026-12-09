import { ClubID, Gender, Person, Role } from '../../types';
import { ResolvedVoter, WhatsAppMemberMapping } from '../../types/whatsapp';
import { addPersonToClubCloud, addLog } from '../syncService';
import {
  cleanWhatsAppPhone,
  isNumericOnlyLabel,
  namesMatch,
  normalizePhone,
  pickPreferredDisplayName,
  sanitizeDocId,
} from './pollFormatting';
import { getPersonCanonicalPhone } from './personDedup';
import { getMappingCanonicalPhone } from './mappingDedup';
import { getMappingUidForClub } from './pollMatching';
import { saveWhatsAppMemberMapping } from './whatsappMutations';

interface AutoAddParams {
  clubId: ClubID;
  voters: ResolvedVoter[];
  mappings?: WhatsAppMemberMapping[];
  clubPeople: Person[];
  usesSkippers: boolean;
  updatedBy?: string;
  attemptedKeys: Set<string>;
}

const isAutoImportRole = (role?: Role): role is Role =>
  role === Role.MEMBER || role === Role.VOLUNTEER || role === Role.INSTRUCTOR;

const isPlaceholderName = (name?: string): boolean => {
  const trimmed = (name || '').trim();
  if (!trimmed) return true;
  if (trimmed === 'משתמש ללא פרופיל' || trimmed.includes('@')) return true;
  return isNumericOnlyLabel(trimmed);
};

export const enrichExistingClubMembersFromPoll = async ({
  clubId,
  voters,
  mappings = [],
  clubPeople,
  attemptedKeys,
}: Pick<AutoAddParams, 'clubId' | 'voters' | 'mappings' | 'clubPeople' | 'attemptedKeys'>): Promise<Person[]> => {
  const mappingByUid = new Map<string, WhatsAppMemberMapping>();
  const mappingByPhone = new Map<string, WhatsAppMemberMapping>();
  mappings.forEach((m) => {
    const uid = getMappingUidForClub(m, clubId);
    if (uid && !mappingByUid.has(uid)) mappingByUid.set(uid, m);
    const phone = getMappingCanonicalPhone(m);
    if (phone && !mappingByPhone.has(phone)) mappingByPhone.set(phone, m);
  });

  const voterByPersonId = new Map<string, ResolvedVoter>();
  voters.forEach((v) => {
    if (v.person && !v.person.isWhatsAppGroupOnly && !voterByPersonId.has(v.person.id)) {
      voterByPersonId.set(v.person.id, v);
    }
  });

  const updated: Person[] = [];

  for (const existing of clubPeople) {
    if (existing.isWhatsAppGroupOnly) continue;
    const normPhone = getPersonCanonicalPhone(existing);
    const voter = voterByPersonId.get(existing.id);
    const mapping =
      voter?.mapping ||
      mappingByUid.get(existing.id) ||
      (normPhone ? mappingByPhone.get(normPhone) : undefined);
    if (!voter && !mapping) continue;

    const cleanPhone =
      (voter ? cleanWhatsAppPhone(voter.phone, voter.voterId) : undefined) ||
      (mapping ? getMappingCanonicalPhone(mapping) : undefined) ||
      '';
    const freshWaPhoto = mapping?.profilePicUrl || voter?.profilePicUrl;
    const canRefreshWaPic = !existing.photoURL || existing.photoURL.includes('pps.whatsapp.net');
    const nextPhoto = freshWaPhoto && canRefreshWaPic ? freshWaPhoto : existing.photoURL;
    const nextPhone = !normPhone && cleanPhone ? cleanPhone : existing.phone;
    const waDisplayName = pickPreferredDisplayName([voter?.displayName, mapping?.pushName]);
    const betterName =
      isPlaceholderName(existing.name) && waDisplayName && !isPlaceholderName(waDisplayName)
        ? (pickPreferredDisplayName([waDisplayName, existing.name]) || existing.name)
        : existing.name;

    const changed =
      nextPhoto !== existing.photoURL ||
      nextPhone !== existing.phone ||
      betterName !== existing.name;
    if (!changed) continue;

    const enrichKey = `enrich:${clubId}:${existing.id}:${nextPhoto || ''}:${nextPhone || ''}:${betterName}`;
    if (attemptedKeys.has(enrichKey)) continue;
    attemptedKeys.add(enrichKey);

    const patched: Person = {
      ...existing,
      name: betterName,
      phone: nextPhone,
      photoURL: nextPhoto,
    };

    try {
      await addPersonToClubCloud(clubId, patched);
      updated.push(patched);
    } catch (err) {
      attemptedKeys.delete(enrichKey);
      addLog(`Poll profile backfill skipped (${existing.name}): ${err}`, 'WARN');
    }
  }

  if (updated.length > 0) {
    addLog(`Backfilled missing WhatsApp details for ${updated.length} existing club members`, 'SYNC');
  }
  return updated;
};

export const autoAddNewPollVotersToClub = async ({
  clubId,
  voters,
  clubPeople,
  usesSkippers,
  updatedBy,
  attemptedKeys,
}: AutoAddParams): Promise<Person[]> => {
  const existingIds = new Set(clubPeople.map((p) => p.id));
  const existingPhones = new Set(
    clubPeople.map((p) => getPersonCanonicalPhone(p)).filter((p): p is string => Boolean(p))
  );

  const candidates = voters.filter((voter) => {
    if (voter.intent !== 'ATTENDING') return false;
    if (!isAutoImportRole(voter.pollRole)) return false;
    if (voter.person && !voter.person.isWhatsAppGroupOnly && existingIds.has(voter.person.id)) return false;

    const waId = `wa_${sanitizeDocId(voter.voterId).slice(0, 48)}`;
    if (existingIds.has(waId)) return false;

    const attemptKey = `${clubId}:${voter.voterId}`;
    if (attemptedKeys.has(attemptKey)) return false;

    const cleanPhone = normalizePhone(cleanWhatsAppPhone(voter.phone, voter.voterId));
    if (cleanPhone && existingPhones.has(cleanPhone)) return false;

    const nameMatched = clubPeople.some((p) => namesMatch(voter.displayName, p.name));
    if (nameMatched) return false;

    return true;
  });

  if (candidates.length === 0) return [];

  const created: Person[] = [];
  for (const voter of candidates) {
    const attemptKey = `${clubId}:${voter.voterId}`;
    attemptedKeys.add(attemptKey);

    const role = voter.pollRole as Role;
    const personId = `wa_${sanitizeDocId(voter.voterId).slice(0, 48)}`;
    const cleanPhone = cleanWhatsAppPhone(voter.phone, voter.voterId) || '';
    const newPerson: Person = {
      id: personId,
      clubId,
      name: voter.displayName,
      gender: Gender.MALE,
      role,
      rank: role === Role.VOLUNTEER ? 4 : 5,
      isSkipper: usesSkippers ? Boolean(voter.detectedIsSkipper || role === Role.INSTRUCTOR) : false,
      phone: cleanPhone,
      photoURL: voter.profilePicUrl,
      tags: Array.from(new Set(voter.detectedTags || [])),
      attendanceCount: 0,
      isWhatsAppGroupOnly: false,
      needsManagerReview: true,
    };

    try {
      await addPersonToClubCloud(clubId, newPerson);
      await saveWhatsAppMemberMapping({
        voterId: voter.voterId,
        pushName: voter.displayName,
        profilePicUrl: voter.profilePicUrl,
        phone: cleanPhone || undefined,
        uid: personId,
        clubId,
        matchedBy: 'BOT_SYNC',
        updatedBy: updatedBy || 'AUTO_POLL_IMPORT',
      });
      existingIds.add(personId);
      if (cleanPhone) {
        const norm = normalizePhone(cleanPhone);
        if (norm) existingPhones.add(norm);
      }
      created.push(newPerson);
    } catch (err) {
      attemptedKeys.delete(attemptKey);
      addLog(`Auto-import new poll voter skipped (${voter.displayName}): ${err}`, 'WARN');
    }
  }

  if (created.length > 0) {
    addLog(`Auto-added ${created.length} new poll voters to club ${clubId}`, 'SYNC', {
      roles: created.map((p) => p.role),
    });
  }
  return created;
};
