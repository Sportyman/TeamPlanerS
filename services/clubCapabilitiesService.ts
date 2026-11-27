import { BoatDefinition, Club } from '../types';

export type ClubDomainKind = 'KAYAK' | 'SAILING' | 'GENERIC';

export interface ClubCapabilities {
  domain: ClubDomainKind;
  usesSkippers: boolean;
  usesBoatPreference: boolean;
  tagsPlaceholder: string;
}

const KAYAK_TAGS_PLACEHOLDER = 'תגיות (למשל: חותר עצמאי, מנוף)...';
const SAILING_TAGS_PLACEHOLDER = 'תגיות (למשל: חובש, איש צוות)...';

export const getClubCapabilities = (
  club?: Pick<Club, 'id' | 'label' | 'domainId'> | null,
  boatDefinitions?: BoatDefinition[]
): ClubCapabilities => {
  if (boatDefinitions && boatDefinitions.length > 0) {
    if (boatDefinitions.some((b) => (b.minSkippers || 0) > 0)) {
      return {
        domain: 'SAILING',
        usesSkippers: true,
        usesBoatPreference: false,
        tagsPlaceholder: SAILING_TAGS_PLACEHOLDER,
      };
    }
  }

  const hint = `${club?.domainId || ''} ${club?.id || ''} ${club?.label || ''}`.toLowerCase();
  if (
    club?.domainId === 'sailing' ||
    club?.id === 'SAILING' ||
    hint.includes('שייט') ||
    hint.includes('סונאר') ||
    hint.includes('sailing')
  ) {
    return {
      domain: 'SAILING',
      usesSkippers: true,
      usesBoatPreference: false,
      tagsPlaceholder: SAILING_TAGS_PLACEHOLDER,
    };
  }

  if (
    club?.domainId === 'kayak' ||
    club?.domainId === 'sup' ||
    club?.id === 'KAYAK' ||
    hint.includes('קיאק') ||
    hint.includes('קייאק') ||
    hint.includes('סאפ') ||
    hint.includes('kayak') ||
    hint.includes('sup') ||
    (boatDefinitions && boatDefinitions.length > 0 && boatDefinitions.every((b) => b.capacity <= 2))
  ) {
    return {
      domain: 'KAYAK',
      usesSkippers: false,
      usesBoatPreference: true,
      tagsPlaceholder: KAYAK_TAGS_PLACEHOLDER,
    };
  }

  return {
    domain: 'GENERIC',
    usesSkippers: false,
    usesBoatPreference: Boolean(boatDefinitions && boatDefinitions.length > 0),
    tagsPlaceholder: KAYAK_TAGS_PLACEHOLDER,
  };
};
