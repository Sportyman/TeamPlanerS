import { BoatType, BoatTypeLabel, DefaultBoatTypes } from '../../types';
import { ClubActivityDomain } from '../clubTerminologyService';
import { PublicShareTeam } from './sharePayloadSanitizer';

export type CleanEquipmentKind = 'SPECIAL' | 'PRIVATE' | 'STANDARD' | 'UNASSIGNED';

export interface CleanEquipmentTotal {
  boatType: string;
  label: string;
  count: number;
  isSpecial: boolean;
}

export interface CleanPairingMember {
  name: string;
  equipmentLabel: string;
  equipmentKind: CleanEquipmentKind;
}

export interface CleanPairingItem {
  id: string;
  members: CleanPairingMember[];
  equipmentText: string;
  isSpecial: boolean;
  isUnassigned: boolean;
  primaryLabel: string;
}

export interface CleanViewData {
  equipmentTotals: CleanEquipmentTotal[];
  specialPairings: CleanPairingItem[];
  regularPairings: CleanPairingItem[];
  totalMembers: number;
  totalPairings: number;
}

const isSpecialEquipment = (boatType: string, label: string): boolean => {
  const upper = boatType.toUpperCase();
  const lower = label.toLowerCase();
  if (upper === DefaultBoatTypes.DOUBLE) return true;
  return (
    lower.includes('זוגי') ||
    lower.includes('טנדם') ||
    lower.includes('מיוחד') ||
    lower.includes('נגיש')
  );
};

const isPrivateEquipment = (boatType: string, label: string): boolean => {
  const upper = boatType.toUpperCase();
  const lower = label.toLowerCase();
  return upper === DefaultBoatTypes.PRIVATE || lower.includes('פרטי');
};

const resolveEquipLabel = (
  boatType: string,
  customLabels: Record<string, string>,
  domain?: ClubActivityDomain
): string => {
  if (!boatType || boatType === 'UNKNOWN') return 'ללא ציוד משויך';
  const raw = customLabels[boatType] || BoatTypeLabel[boatType as BoatType] || boatType;
  if (domain === 'KAYAK' && raw.trim() === 'פרטי') return 'קיאק פרטי';
  return raw;
};

const resolveEquipKind = (boatType: string, label: string, isUnassigned: boolean): CleanEquipmentKind => {
  if (isUnassigned) return 'UNASSIGNED';
  if (isSpecialEquipment(boatType, label)) return 'SPECIAL';
  if (isPrivateEquipment(boatType, label)) return 'PRIVATE';
  return 'STANDARD';
};

const formatEquipmentParts = (counts: Map<string, number>): string => {
  const parts: string[] = [];
  counts.forEach((count, label) => {
    parts.push(count > 1 ? `${count} ${label}` : label);
  });
  return parts.join(' + ');
};

export const buildCleanViewData = (
  teams: PublicShareTeam[],
  customLabels: Record<string, string>,
  domain?: ClubActivityDomain
): CleanViewData => {
  const equipMap = new Map<string, CleanEquipmentTotal>();

  teams.forEach((team) => {
    const unitCount = typeof team.boatCount === 'number' ? team.boatCount : (team.boatType === 'UNKNOWN' ? 0 : 1);
    if (!team.boatType || team.boatType === 'UNKNOWN' || unitCount <= 0) return;
    const label = resolveEquipLabel(team.boatType, customLabels, domain);
    const existing = equipMap.get(team.boatType);
    if (existing) {
      existing.count += unitCount;
    } else {
      equipMap.set(team.boatType, {
        boatType: team.boatType,
        label,
        count: unitCount,
        isSpecial: isSpecialEquipment(team.boatType, label),
      });
    }
  });

  const equipmentTotals = Array.from(equipMap.values()).sort((a, b) => {
    if (a.isSpecial !== b.isSpecial) return a.isSpecial ? -1 : 1;
    return b.count - a.count;
  });

  const buddyBuckets = new Map<string, PublicShareTeam[]>();
  const buddyOrder: Array<{ kind: 'POD'; key: string } | { kind: 'SINGLE'; team: PublicShareTeam }> = [];

  teams.forEach((team) => {
    const rawPod = (team.buddyGroup || '').trim();
    const isRealPod = Boolean(rawPod) && rawPod !== 'קיאק יחיד בודד';
    if (isRealPod) {
      const existing = buddyBuckets.get(rawPod);
      if (existing) existing.push(team);
      else {
        buddyBuckets.set(rawPod, [team]);
        buddyOrder.push({ kind: 'POD', key: rawPod });
      }
    } else {
      buddyOrder.push({ kind: 'SINGLE', team });
    }
  });

  const items: CleanPairingItem[] = buddyOrder.map((entry, idx) => {
    const groupTeams = entry.kind === 'POD' ? (buddyBuckets.get(entry.key) || []) : [entry.team];
    const members: CleanPairingMember[] = [];
    const countsByLabel = new Map<string, number>();
    let hasSpecial = false;
    let allUnassigned = true;
    let primaryLabel = '';

    groupTeams.forEach((t) => {
      const unitCount = typeof t.boatCount === 'number' ? t.boatCount : (t.boatType === 'UNKNOWN' ? 0 : 1);
      const isUn = !t.boatType || t.boatType === 'UNKNOWN' || unitCount <= 0;
      if (!isUn) allUnassigned = false;
      const label = resolveEquipLabel(t.boatType, customLabels, domain);
      const equipKind = resolveEquipKind(t.boatType, label, isUn);
      if (!primaryLabel) primaryLabel = label;
      if (equipKind === 'SPECIAL') hasSpecial = true;
      if (!isUn) {
        countsByLabel.set(label, (countsByLabel.get(label) || 0) + unitCount);
      }
      t.members.forEach((m) => {
        members.push({
          name: m.name,
          equipmentLabel: isUn ? 'ללא שיוך' : label,
          equipmentKind: equipKind,
        });
      });
    });

    return {
      id: groupTeams[0]?.id || `clean-${idx}`,
      members,
      equipmentText: allUnassigned ? 'ללא שיוך ציוד' : formatEquipmentParts(countsByLabel),
      isSpecial: hasSpecial,
      isUnassigned: allUnassigned,
      primaryLabel,
    };
  });

  const specialPairings = items.filter((i) => i.isSpecial && !i.isUnassigned);
  const regularPairings = [
    ...items.filter((i) => !i.isSpecial && !i.isUnassigned),
    ...items.filter((i) => i.isUnassigned),
  ];

  return {
    equipmentTotals,
    specialPairings,
    regularPairings,
    totalMembers: items.reduce((sum, item) => sum + item.members.length, 0),
    totalPairings: specialPairings.length + regularPairings.length,
  };
};
