import { ClubID, Person, Role } from '../../types';
import { KeywordRule, PollEvent, ResolvedPollSummary, WhatsAppMemberMapping } from '../../types/whatsapp';
import { DEFAULT_KEYWORD_RULES } from '../../config/whatsappDefaults';
import { classifyOption, namesMatch } from '../whatsapp/pollFormatting';
import { getMappingUidForClub } from '../whatsapp/pollMatching';
import { getPersonCanonicalPhone, getPicKey } from '../whatsapp/personDedup';
import { getMappingCanonicalPhone } from '../whatsapp/mappingDedup';

export type ParticipantCategoryKey = 'MEMBER' | 'VOLUNTEER';

export interface SplitCategories {
  members: Person[];
  volunteers: Person[];
  unassigned: Person[];
}

const SYSTEM_IMPORT_NOTES = new Set([
  'נוסף אוטומטית מהצבעה בסקר וואטסאפ',
  'יובא מקבוצת וואטסאפ',
  'אורח מסקר וואטסאפ',
]);

const SYSTEM_WHATSAPP_TAGS = new Set(['וואטסאפ', 'קבוצת וואטסאפ']);

export const getRealMedicalNotes = (notes?: string): string => {
  const trimmed = (notes || '').trim();
  if (!trimmed || SYSTEM_IMPORT_NOTES.has(trimmed)) return '';
  return trimmed;
};

export const filterVisiblePersonTags = (tags?: string[]): string[] =>
  (tags || []).filter((t) => !SYSTEM_WHATSAPP_TAGS.has(t.trim()));

export const resolveCategoryOrder = (
  activePoll: PollEvent | null | undefined,
  keywordRules?: KeywordRule[]
): [ParticipantCategoryKey, ParticipantCategoryKey] => {
  const options = activePoll?.options || [];
  if (options.length === 0) return ['MEMBER', 'VOLUNTEER'];

  const rules = keywordRules?.length ? keywordRules : DEFAULT_KEYWORD_RULES;
  let firstMemberIdx = -1;
  let firstVolunteerIdx = -1;

  options.forEach((opt, idx) => {
    const cls = classifyOption(opt, rules);
    if (cls.intent !== 'ATTENDING') return;
    if (cls.detectedRole === Role.MEMBER && firstMemberIdx === -1) {
      firstMemberIdx = idx;
    } else if (
      (cls.detectedRole === Role.VOLUNTEER || cls.detectedRole === Role.INSTRUCTOR) &&
      firstVolunteerIdx === -1
    ) {
      firstVolunteerIdx = idx;
    }
  });

  if (firstVolunteerIdx !== -1 && (firstMemberIdx === -1 || firstVolunteerIdx < firstMemberIdx)) {
    return ['VOLUNTEER', 'MEMBER'];
  }
  return ['MEMBER', 'VOLUNTEER'];
};

export const CATEGORY_BUCKET_META: Record<ParticipantCategoryKey | 'UNASSIGNED', { title: string; dotClass: string }> = {
  MEMBER: { title: 'חברים', dotClass: 'bg-sky-500' },
  VOLUNTEER: { title: 'מתנדבים', dotClass: 'bg-orange-500' },
  UNASSIGNED: { title: 'טרם שויך תפקיד', dotClass: 'bg-amber-500' },
};

export const splitPeopleByCategory = (list: Person[]): SplitCategories => {
  const members: Person[] = [];
  const volunteers: Person[] = [];
  const unassigned: Person[] = [];

  list.forEach((person) => {
    if (person.role === Role.VOLUNTEER || person.role === Role.INSTRUCTOR) {
      volunteers.push(person);
    } else if (person.role === Role.UNASSIGNED) {
      unassigned.push(person);
    } else {
      // MEMBER and GUEST appear under members by default
      members.push(person);
    }
  });

  return { members, volunteers, unassigned };
};

export const getOrderedCategoryBuckets = (
  list: Person[],
  categoryOrder: [ParticipantCategoryKey, ParticipantCategoryKey]
): Array<{ key: ParticipantCategoryKey | 'UNASSIGNED'; items: Person[] }> => {
  const { members, volunteers, unassigned } = splitPeopleByCategory(list);
  return [
    ...categoryOrder.map((key) => ({ key, items: key === 'MEMBER' ? members : volunteers })),
    ...(unassigned.length > 0 ? [{ key: 'UNASSIGNED' as const, items: unassigned }] : []),
  ].filter((b) => b.items.length > 0);
};

export const computeNotInWhatsAppSet = (
  people: Person[],
  mappings: WhatsAppMemberMapping[],
  clubId: ClubID | null | undefined,
  hasLinkedGroup: boolean,
  summary?: ResolvedPollSummary | null
): Set<string> => {
  const result = new Set<string>();
  if (!hasLinkedGroup || !clubId || mappings.length === 0) return result;

  const linkedUids = new Set<string>();
  const phones = new Set<string>();
  const pics = new Set<string>();
  const pushNames: string[] = [];

  mappings.forEach((m) => {
    const uid = getMappingUidForClub(m, clubId);
    if (uid) linkedUids.add(uid);
    const phone = getMappingCanonicalPhone(m);
    if (phone) phones.add(phone);
    const pic = getPicKey(m.profilePicUrl);
    if (pic) pics.add(pic);
    if (m.pushName?.trim()) pushNames.push(m.pushName.trim());
  });

  people.forEach((person) => {
    if (person.isWhatsAppGroupOnly) return;
    if (summary?.personStatusMap[person.id]) return;
    if (linkedUids.has(person.id)) return;
    const phone = getPersonCanonicalPhone(person);
    if (phone && phones.has(phone)) return;
    const pic = getPicKey(person.photoURL);
    if (pic && pics.has(pic)) return;
    if (pushNames.some((n) => namesMatch(n, person.name))) return;
    result.add(person.id);
  });

  return result;
};
