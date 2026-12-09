import { Team } from '../../types';
import { getGroupSizeLabel } from '../clubTerminologyService';

export interface BoardPairingGroup {
  key: string;
  groupNumber: number;
  title: string;
  sizeLabel: string;
  equipmentSummary: string;
  memberCount: number;
  isUnassigned: boolean;
  isEmptyOnly: boolean;
  isSoloWarning: boolean;
  teams: Array<{ team: Team; flatIndex: number }>;
}

const summarizeEquip = (teams: Team[], boatLabels: Record<string, string>): string => {
  const counts = new Map<string, number>();
  teams.forEach((t) => {
    if (!t.boatType || t.boatType === 'UNKNOWN') return;
    const label = boatLabels[t.boatType] || t.boatType;
    counts.set(label, (counts.get(label) || 0) + Math.max(1, t.boatCount || 1));
  });
  const parts: string[] = [];
  counts.forEach((cnt, lbl) => parts.push(cnt > 1 ? `${cnt} ${lbl}` : lbl));
  return parts.join(' + ');
};

export const buildBoardGroups = (
  teams: Team[],
  boatLabels: Record<string, string>
): BoardPairingGroup[] => {
  const buckets = new Map<string, Array<{ team: Team; flatIndex: number }>>();
  const order: string[] = [];

  teams.forEach((team, flatIndex) => {
    const rawPod = (team.buddyGroup || '').trim();
    const isPod = Boolean(rawPod) && rawPod !== 'קיאק יחיד בודד';
    const key = isPod ? `pod:${rawPod}` : `team:${team.id}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.push({ team, flatIndex });
    } else {
      buckets.set(key, [{ team, flatIndex }]);
      order.push(key);
    }
  });

  let activeGroupSeq = 1;
  return order.map((key) => {
    const entries = buckets.get(key) || [];
    const groupTeams = entries.map((e) => e.team);
    const memberCount = groupTeams.reduce((sum, t) => sum + t.members.length, 0);
    const isUnassigned = groupTeams.every((t) => !t.boatType || t.boatType === 'UNKNOWN');
    const isEmptyOnly = !isUnassigned && memberCount === 0;
    const isSoloWarning = !isUnassigned && memberCount === 1;
    const sizeLabel = isUnassigned
      ? 'ממתין לשיבוץ'
      : isEmptyOnly
      ? 'ריקה'
      : getGroupSizeLabel(memberCount);

    const groupNumber = isUnassigned || isEmptyOnly ? 0 : activeGroupSeq++;
    const title = isUnassigned
      ? 'ללא שיוך ציוד'
      : isEmptyOnly
      ? 'יחידה ריקה'
      : `קבוצה ${groupNumber}`;

    return {
      key,
      groupNumber,
      title,
      sizeLabel,
      equipmentSummary: summarizeEquip(groupTeams, boatLabels),
      memberCount,
      isUnassigned,
      isEmptyOnly,
      isSoloWarning,
      teams: entries,
    };
  });
};
