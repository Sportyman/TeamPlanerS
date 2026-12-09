import { BoardPairingGroup } from './boardGrouping';

export interface PairingGroupTheme {
  sectionClass: string;
  badgeClass: string;
  cardClass: string;
  memberClass: string;
  chainBorderClass: string;
  chainTextClass: string;
  headerTintClass: string;
}

const GROUP_PALETTES: PairingGroupTheme[] = [
  {
    sectionClass: 'border-sky-300 bg-sky-50/45',
    badgeClass: 'bg-sky-700 text-white',
    cardClass: 'bg-sky-50/80 border-sky-300',
    memberClass: 'bg-sky-100/85 border-sky-300',
    chainBorderClass: 'border-sky-400',
    chainTextClass: 'text-sky-700',
    headerTintClass: 'bg-sky-100/70 text-sky-900 border-sky-200',
  },
  {
    sectionClass: 'border-emerald-300 bg-emerald-50/45',
    badgeClass: 'bg-emerald-700 text-white',
    cardClass: 'bg-emerald-50/80 border-emerald-300',
    memberClass: 'bg-emerald-100/85 border-emerald-300',
    chainBorderClass: 'border-emerald-400',
    chainTextClass: 'text-emerald-700',
    headerTintClass: 'bg-emerald-100/70 text-emerald-900 border-emerald-200',
  },
  {
    sectionClass: 'border-violet-300 bg-violet-50/45',
    badgeClass: 'bg-violet-700 text-white',
    cardClass: 'bg-violet-50/80 border-violet-300',
    memberClass: 'bg-violet-100/85 border-violet-300',
    chainBorderClass: 'border-violet-400',
    chainTextClass: 'text-violet-700',
    headerTintClass: 'bg-violet-100/70 text-violet-900 border-violet-200',
  },
  {
    sectionClass: 'border-amber-300 bg-amber-50/45',
    badgeClass: 'bg-amber-700 text-white',
    cardClass: 'bg-amber-50/80 border-amber-300',
    memberClass: 'bg-amber-100/85 border-amber-300',
    chainBorderClass: 'border-amber-400',
    chainTextClass: 'text-amber-700',
    headerTintClass: 'bg-amber-100/70 text-amber-900 border-amber-200',
  },
  {
    sectionClass: 'border-teal-300 bg-teal-50/45',
    badgeClass: 'bg-teal-700 text-white',
    cardClass: 'bg-teal-50/80 border-teal-300',
    memberClass: 'bg-teal-100/85 border-teal-300',
    chainBorderClass: 'border-teal-400',
    chainTextClass: 'text-teal-700',
    headerTintClass: 'bg-teal-100/70 text-teal-900 border-teal-200',
  },
  {
    sectionClass: 'border-rose-300 bg-rose-50/45',
    badgeClass: 'bg-rose-700 text-white',
    cardClass: 'bg-rose-50/80 border-rose-300',
    memberClass: 'bg-rose-100/85 border-rose-300',
    chainBorderClass: 'border-rose-400',
    chainTextClass: 'text-rose-700',
    headerTintClass: 'bg-rose-100/70 text-rose-900 border-rose-200',
  },
  {
    sectionClass: 'border-indigo-300 bg-indigo-50/45',
    badgeClass: 'bg-indigo-700 text-white',
    cardClass: 'bg-indigo-50/80 border-indigo-300',
    memberClass: 'bg-indigo-100/85 border-indigo-300',
    chainBorderClass: 'border-indigo-400',
    chainTextClass: 'text-indigo-700',
    headerTintClass: 'bg-indigo-100/70 text-indigo-900 border-indigo-200',
  },
  {
    sectionClass: 'border-orange-300 bg-orange-50/45',
    badgeClass: 'bg-orange-700 text-white',
    cardClass: 'bg-orange-50/80 border-orange-300',
    memberClass: 'bg-orange-100/85 border-orange-300',
    chainBorderClass: 'border-orange-400',
    chainTextClass: 'text-orange-700',
    headerTintClass: 'bg-orange-100/70 text-orange-900 border-orange-200',
  },
];

const UNASSIGNED_THEME: PairingGroupTheme = {
  sectionClass: 'border-red-300 bg-red-50/40',
  badgeClass: 'bg-red-700 text-white',
  cardClass: 'bg-red-50/80 border-red-300',
  memberClass: 'bg-red-100/80 border-red-200',
  chainBorderClass: 'border-red-300',
  chainTextClass: 'text-red-600',
  headerTintClass: 'bg-red-100/70 text-red-900 border-red-200',
};

const SOLO_WARNING_THEME: PairingGroupTheme = {
  sectionClass: 'border-amber-300 bg-amber-50/50',
  badgeClass: 'bg-amber-700 text-white',
  cardClass: 'bg-amber-50/90 border-amber-300',
  memberClass: 'bg-amber-100/80 border-amber-300',
  chainBorderClass: 'border-amber-400',
  chainTextClass: 'text-amber-700',
  headerTintClass: 'bg-amber-100/80 text-amber-900 border-amber-200',
};

export const getBoardGroupTheme = (group: BoardPairingGroup): PairingGroupTheme => {
  if (group.isUnassigned) return UNASSIGNED_THEME;
  if (group.isSoloWarning) return SOLO_WARNING_THEME;
  const idx = Math.max(0, group.groupNumber - 1) % GROUP_PALETTES.length;
  return GROUP_PALETTES[idx];
};
