import { Person, Role } from '../../types';
import { KeywordRule, PollEvent } from '../../types/whatsapp';
import { DEFAULT_KEYWORD_RULES } from '../../config/whatsappDefaults';
import { classifyOption } from '../whatsapp/pollFormatting';

export type ParticipantCategoryKey = 'MEMBER' | 'VOLUNTEER';

export interface SplitCategories {
  members: Person[];
  volunteers: Person[];
  unassigned: Person[];
}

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
