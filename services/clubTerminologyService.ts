import { Club } from '../types';

export type ClubActivityDomain = 'SAILING' | 'KAYAK' | 'SUP' | 'CYCLING' | 'CLIMBING' | 'NAVIGATION' | 'GENERIC';

export interface ClubTerminology {
  domain: ClubActivityDomain;
  unitLabel: string;
  unitPlural: string;
  unitDefinite: string;
  emptyUnitLabel: string;
  inThisUnit: string;
}

const DOMAIN_TERMS: Record<ClubActivityDomain, ClubTerminology> = {
  SAILING: {
    domain: 'SAILING',
    unitLabel: 'סירה',
    unitPlural: 'סירות',
    unitDefinite: 'הסירה',
    emptyUnitLabel: 'סירה ריקה',
    inThisUnit: 'בסירה זו',
  },
  KAYAK: {
    domain: 'KAYAK',
    unitLabel: 'קיאק',
    unitPlural: 'קיאקים',
    unitDefinite: 'הקיאק',
    emptyUnitLabel: 'קיאק ריק',
    inThisUnit: 'בקיאק זה',
  },
  SUP: {
    domain: 'SUP',
    unitLabel: 'גלשן',
    unitPlural: 'גלשנים',
    unitDefinite: 'הגלשן',
    emptyUnitLabel: 'גלשן ריק',
    inThisUnit: 'בגלשן זה',
  },
  CYCLING: {
    domain: 'CYCLING',
    unitLabel: 'צוות',
    unitPlural: 'צוותים',
    unitDefinite: 'הצוות',
    emptyUnitLabel: 'צוות ריק',
    inThisUnit: 'בצוות זה',
  },
  CLIMBING: {
    domain: 'CLIMBING',
    unitLabel: 'קבוצה',
    unitPlural: 'קבוצות',
    unitDefinite: 'הקבוצה',
    emptyUnitLabel: 'קבוצה ריקה',
    inThisUnit: 'בקבוצה זו',
  },
  NAVIGATION: {
    domain: 'NAVIGATION',
    unitLabel: 'קבוצה',
    unitPlural: 'קבוצות',
    unitDefinite: 'הקבוצה',
    emptyUnitLabel: 'קבוצה ריקה',
    inThisUnit: 'בקבוצה זו',
  },
  GENERIC: {
    domain: 'GENERIC',
    unitLabel: 'קבוצה',
    unitPlural: 'קבוצות',
    unitDefinite: 'הקבוצה',
    emptyUnitLabel: 'קבוצה ריקה',
    inThisUnit: 'בקבוצה זו',
  },
};

export const resolveClubTerminology = (
  club?: Pick<Club, 'id' | 'label' | 'domainId'> | null,
  activeEquipmentLabels: string[] = []
): ClubTerminology => {
  const clubHint = `${club?.domainId || ''} ${club?.id || ''} ${club?.label || ''}`.toLowerCase();
  const equipHint = activeEquipmentLabels.join(' ').toLowerCase();
  const combined = `${clubHint} ${equipHint}`;

  if (
    club?.domainId === 'sailing' ||
    club?.id === 'SAILING' ||
    combined.includes('שייט') ||
    combined.includes('מפרש') ||
    combined.includes('סונאר') ||
    combined.includes('sailing')
  ) {
    return DOMAIN_TERMS.SAILING;
  }

  if (
    club?.domainId === 'sup' ||
    ((clubHint.includes('סאפ') || clubHint.includes('sup')) && !combined.includes('קיאק') && !combined.includes('קייאק'))
  ) {
    return DOMAIN_TERMS.SUP;
  }

  if (
    club?.domainId === 'kayak' ||
    club?.id === 'KAYAK' ||
    club?.id === 'KAYAKS' ||
    combined.includes('קיאק') ||
    combined.includes('קייאק') ||
    combined.includes('קאיאק') ||
    combined.includes('חתירה') ||
    combined.includes('kayak')
  ) {
    return DOMAIN_TERMS.KAYAK;
  }

  if (
    club?.domainId === 'cycling' ||
    clubHint.includes('אופנ') ||
    clubHint.includes('רכיבה') ||
    combined.includes('טנדם') ||
    clubHint.includes('cycling')
  ) {
    return DOMAIN_TERMS.CYCLING;
  }

  if (clubHint.includes('טיפוס') || clubHint.includes('סנפלינג') || clubHint.includes('הרים')) {
    return DOMAIN_TERMS.CLIMBING;
  }

  if (clubHint.includes('ניווט') || clubHint.includes('צלילה')) {
    return DOMAIN_TERMS.NAVIGATION;
  }

  return DOMAIN_TERMS.GENERIC;
};

export const getGroupSizeLabel = (count: number): string => {
  if (count <= 0) return '';
  if (count === 1) return 'משתתף יחיד';
  if (count === 2) return 'זוג';
  if (count === 3) return 'שלישייה';
  if (count === 4) return 'רביעייה';
  return `קבוצה (${count})`;
};
