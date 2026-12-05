import { ClubID, Gender, Person, Role } from '../../types';
import { ResolvedVoter } from '../../types/whatsapp';
import { addPersonToClubCloud, addLog } from '../syncService';
import { cleanWhatsAppPhone, namesMatch, normalizePhone, sanitizeDocId } from './pollFormatting';
import { getPersonCanonicalPhone } from './personDedup';
import { saveWhatsAppMemberMapping } from './whatsappMutations';

interface AutoAddParams {
  clubId: ClubID;
  voters: ResolvedVoter[];
  clubPeople: Person[];
  usesSkippers: boolean;
  updatedBy?: string;
  attemptedKeys: Set<string>;
}

const isAutoImportRole = (role?: Role): role is Role =>
  role === Role.MEMBER || role === Role.VOLUNTEER || role === Role.INSTRUCTOR;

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
      rank: role === Role.INSTRUCTOR ? 5 : role === Role.VOLUNTEER ? 4 : 2,
      isSkipper: usesSkippers ? Boolean(voter.detectedIsSkipper || role === Role.INSTRUCTOR) : false,
      phone: cleanPhone,
      photoURL: voter.profilePicUrl,
      notes: 'נוסף אוטומטית מהצבעה בסקר וואטסאפ',
      tags: Array.from(new Set(['וואטסאפ', ...(voter.detectedTags || [])])),
      attendanceCount: 0,
      isWhatsAppGroupOnly: false,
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
