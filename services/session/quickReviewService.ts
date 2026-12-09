import { ClubID, Person, Role } from '../../types';
import { ResolvedPollSummary, WhatsAppMemberMapping } from '../../types/whatsapp';
import { addPersonToClubCloud } from '../syncService';
import { isNumericOnlyLabel, sanitizeDocId } from '../whatsapp/pollFormatting';
import { getMappingUidForClub } from '../whatsapp/pollMatching';
import { saveWhatsAppMemberMapping } from '../whatsapp/whatsappMutations';

export interface QuickReviewDraft {
  name: string;
  role: Role;
  preferredBoatType: string;
  rank: number;
  isSkipper: boolean;
}

export interface QuickReviewUndoItem {
  previousPerson: Person;
  existedInStore: boolean;
}

export interface QuickReviewUndoBatch {
  label: string;
  items: QuickReviewUndoItem[];
  approvedPeople: Person[];
}

export const isPlaceholderReviewName = (name?: string): boolean => {
  const trimmed = (name || '').trim();
  if (!trimmed) return true;
  if (trimmed === 'משתמש ללא פרופיל' || trimmed.includes('@')) return true;
  return isNumericOnlyLabel(trimmed);
};

export const isPersonPendingQuickReview = (
  person: Person,
  presentSet: Set<string>,
  summary: ResolvedPollSummary | null
): boolean => {
  if (person.needsManagerReview === false || Boolean(person.managerReviewedAt)) return false;
  if (person.needsManagerReview === true) return true;

  const isWhatsAppOrigin = Boolean(person.isWhatsAppGroupOnly || person.id.startsWith('wa_'));
  if (!isWhatsAppOrigin) return false;

  const isAttending = presentSet.has(person.id) || summary?.personStatusMap[person.id]?.intent === 'ATTENDING';
  return isAttending || person.role === Role.UNASSIGNED || isPlaceholderReviewName(person.name);
};

export const getPendingReviewPeople = (
  people: Person[],
  presentIds: string[],
  summary: ResolvedPollSummary | null
): Person[] => {
  const presentSet = new Set(presentIds);
  return people
    .filter((p) => isPersonPendingQuickReview(p, presentSet, summary))
    .sort((a, b) => {
      const aAttending = presentSet.has(a.id) || summary?.personStatusMap[a.id]?.intent === 'ATTENDING' ? 0 : 1;
      const bAttending = presentSet.has(b.id) || summary?.personStatusMap[b.id]?.intent === 'ATTENDING' ? 0 : 1;
      if (aAttending !== bAttending) return aAttending - bAttending;
      const aMissing = isPlaceholderReviewName(a.name) || a.role === Role.UNASSIGNED ? 0 : 1;
      const bMissing = isPlaceholderReviewName(b.name) || b.role === Role.UNASSIGNED ? 0 : 1;
      if (aMissing !== bMissing) return aMissing - bMissing;
      return a.name.localeCompare(b.name, 'he');
    });
};

export const createInitialQuickReviewDraft = (person: Person): QuickReviewDraft => ({
  name: person.name,
  role: person.role,
  preferredBoatType: person.preferredBoatType || '',
  rank: person.managerReviewedAt ? Math.min(5, Math.max(1, person.rank || 5)) : 5,
  isSkipper: Boolean(person.isSkipper),
});

export const approveQuickReviewBatch = async (params: {
  clubId: ClubID;
  entries: Array<{ person: Person; draft: QuickReviewDraft }>;
  allPeople: Person[];
  mappings?: WhatsAppMemberMapping[];
  updatedBy?: string;
  setPeople: (next: Person[]) => void;
}): Promise<QuickReviewUndoBatch> => {
  const { clubId, entries, allPeople, mappings = [], updatedBy, setPeople } = params;
  const nowIso = new Date().toISOString();
  const undoItems: QuickReviewUndoItem[] = [];
  const nextById = new Map<string, Person>();
  const storeIds = new Set(allPeople.filter((p) => p.clubId === clubId).map((p) => p.id));

  for (const { person, draft } of entries) {
    undoItems.push({ previousPerson: { ...person }, existedInStore: storeIds.has(person.id) });
    const cleanName = draft.name.trim() || person.name;
    const parts = cleanName.split(/\s+/);
    const nextPerson: Person = {
      ...person,
      clubId,
      name: cleanName,
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' '),
      role: draft.role,
      preferredBoatType: draft.preferredBoatType,
      rank: Math.min(5, Math.max(1, draft.rank)),
      isSkipper: draft.isSkipper,
      isWhatsAppGroupOnly: false,
      needsManagerReview: false,
      managerReviewedAt: nowIso,
      ...(draft.role !== person.role ? { roleUpdatedAt: nowIso } : {}),
    };
    nextById.set(person.id, nextPerson);
  }

  const nextList = Array.from(nextById.values());
  await Promise.all(
    nextList.map(async (nextPerson, idx) => {
      await addPersonToClubCloud(clubId, nextPerson);
      const prev = undoItems[idx].previousPerson;
      if (nextPerson.name !== prev.name) {
        const matchedMapping = mappings.find(
          (m) => getMappingUidForClub(m, clubId) === nextPerson.id || `wa_${sanitizeDocId(m.voterId).slice(0, 48)}` === nextPerson.id
        );
        if (matchedMapping) {
          await saveWhatsAppMemberMapping({
            voterId: matchedMapping.voterId,
            pushName: nextPerson.name,
            profilePicUrl: matchedMapping.profilePicUrl,
            phone: matchedMapping.phone || nextPerson.phone,
            uid: nextPerson.id,
            clubId,
            matchedBy: matchedMapping.matchedBy || 'MANUAL',
            updatedBy: updatedBy || 'QUICK_REVIEW',
          });
        }
      }
    })
  );

  const merged = allPeople.map((p) => (p.clubId === clubId && nextById.has(p.id) ? nextById.get(p.id)! : p));
  nextList.forEach((np) => {
    if (!storeIds.has(np.id)) merged.push(np);
  });
  setPeople(merged);

  const label = nextList.length === 1 ? nextList[0].name : `${nextList.length} משתתפים`;
  return { label, items: undoItems, approvedPeople: nextList };
};

export const undoQuickReviewBatch = async (params: {
  clubId: ClubID;
  batch: QuickReviewUndoBatch;
  allPeople: Person[];
  setPeople: (next: Person[]) => void;
}): Promise<void> => {
  const { clubId, batch, allPeople, setPeople } = params;
  const restoredById = new Map<string, Person>();

  await Promise.all(
    batch.items.map(async ({ previousPerson }) => {
      const reverted: Person = {
        ...previousPerson,
        isWhatsAppGroupOnly: false,
        needsManagerReview: true,
        managerReviewedAt: '',
      };
      await addPersonToClubCloud(clubId, reverted);
      restoredById.set(previousPerson.id, { ...reverted, managerReviewedAt: undefined });
    })
  );

  const existingIds = new Set(allPeople.filter((p) => p.clubId === clubId).map((p) => p.id));
  const merged = allPeople.map((p) => (p.clubId === clubId && restoredById.has(p.id) ? restoredById.get(p.id)! : p));
  restoredById.forEach((rp, id) => {
    if (!existingIds.has(id)) merged.push(rp);
  });
  setPeople(merged);
};

export const redoQuickReviewBatch = async (params: {
  clubId: ClubID;
  batch: QuickReviewUndoBatch;
  allPeople: Person[];
  setPeople: (next: Person[]) => void;
}): Promise<void> => {
  const { clubId, batch, allPeople, setPeople } = params;
  const byId = new Map(batch.approvedPeople.map((p) => [p.id, p]));
  await Promise.all(batch.approvedPeople.map((p) => addPersonToClubCloud(clubId, p)));
  const existingIds = new Set(allPeople.filter((p) => p.clubId === clubId).map((p) => p.id));
  const merged = allPeople.map((p) => (p.clubId === clubId && byId.has(p.id) ? byId.get(p.id)! : p));
  batch.approvedPeople.forEach((ap) => {
    if (!existingIds.has(ap.id)) merged.push(ap);
  });
  setPeople(merged);
};
