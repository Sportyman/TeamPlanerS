import { Person, Role, Team } from '../../types';
import { areMembersCompatible, hasAffinityBetweenMembers } from '../pairingHelpers';

interface WaterPod {
  label: string;
  items: Team[];
  warn?: string;
}

const isVolOrInstr = (p?: Person) => p?.role === Role.VOLUNTEER || p?.role === Role.INSTRUCTOR;
const podTotalMembers = (items: Team[]) => items.reduce((s, t) => s + t.members.length, 0);

const shuffleArr = <T,>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const pickCandidate = <T,>(items: T[], randomize?: boolean): T =>
  randomize && items.length > 1 ? items[Math.floor(Math.random() * items.length)] : items[0];

const findBestMatchIndex = (anchor: Team, pool: Team[], randomize?: boolean): number => {
  const compatIndices = pool
    .map((cand, idx) => ({ cand, idx }))
    .filter(({ cand }) => areMembersCompatible(anchor.members, cand.members));
  if (compatIndices.length === 0) return -1;

  const affinity = compatIndices.filter(({ cand }) => hasAffinityBetweenMembers(anchor.members, cand.members));
  if (affinity.length > 0) return pickCandidate(affinity, randomize).idx;

  const anchorIsVol = isVolOrInstr(anchor.members[0]);
  if (anchorIsVol) {
    const memberCands = compatIndices.filter(({ cand }) => !isVolOrInstr(cand.members[0]));
    if (memberCands.length > 0) return pickCandidate(memberCands, randomize).idx;
  } else {
    const volCands = compatIndices.filter(({ cand }) => isVolOrInstr(cand.members[0]));
    if (volCands.length > 0) return pickCandidate(volCands, randomize).idx;
  }
  return pickCandidate(compatIndices, randomize).idx;
};

export const groupTeamsIntoWaterPods = (
  multiTeams: Team[],
  singleTeams: Team[],
  options?: { randomize?: boolean }
): Team[] => {
  const randomize = options?.randomize;
  const soloPool = [...singleTeams, ...multiTeams.filter((t) => t.members.length === 1)];
  const baseMultiTeams = multiTeams.filter((t) => t.members.length >= 2);
  if (soloPool.length === 0) return baseMultiTeams;

  const preGroupedMap = new Map<string, Team[]>();
  const freeSolos: Team[] = [];
  soloPool.forEach((t) => {
    if (t.buddyGroup) {
      const list = preGroupedMap.get(t.buddyGroup) || [];
      list.push(t);
      preGroupedMap.set(t.buddyGroup, list);
    } else {
      freeSolos.push(t);
    }
  });

  const pods: WaterPod[] = [];
  preGroupedMap.forEach((items) => {
    if (items.length >= 2) pods.push({ label: 'תיאום קבוצתי', items });
    else freeSolos.push(...items);
  });

  const sortedPool = randomize
    ? [
        ...shuffleArr(freeSolos.filter((t) => isVolOrInstr(t.members[0]))),
        ...shuffleArr(freeSolos.filter((t) => !isVolOrInstr(t.members[0]) && (t.members[0]?.rank || 0) <= 2)),
        ...shuffleArr(freeSolos.filter((t) => !isVolOrInstr(t.members[0]) && (t.members[0]?.rank || 0) > 2)),
      ]
    : [...freeSolos].sort((a, b) => {
        const aVol = isVolOrInstr(a.members[0]) ? 0 : 1;
        const bVol = isVolOrInstr(b.members[0]) ? 0 : 1;
        if (aVol !== bVol) return aVol - bVol;
        return (b.members[0]?.rank || 0) - (a.members[0]?.rank || 0);
      });

  const remaining: Team[] = [];
  while (sortedPool.length > 0) {
    const first = sortedPool.shift()!;
    const matchIdx = findBestMatchIndex(first, sortedPool, randomize);
    if (matchIdx === -1) {
      remaining.push(first);
      continue;
    }
    const partner = sortedPool.splice(matchIdx, 1)[0];
    const hasVol = isVolOrInstr(first.members[0]) || isVolOrInstr(partner.members[0]);
    const lowPair = !hasVol && (first.members[0]?.rank || 0) <= 2 && (partner.members[0]?.rank || 0) <= 2;
    pods.push({
      label: hasVol ? 'מתנדב + חבר' : lowPair ? 'זוג חברים' : 'זוג מנוסה',
      items: [first, partner],
      warn: lowPair ? 'זוג יחידים בדירוג נמוך ללא מתנדב' : undefined,
    });
  }

  const unattached: Team[] = [];
  const attachedToMulti = new Map<string, Team[]>();

  for (const solo of remaining) {
    const affPods = pods
      .map((p, idx) => ({ p, idx }))
      .filter(
        ({ p }) =>
          podTotalMembers(p.items) === 2 &&
          p.items.every((it) => areMembersCompatible(it.members, solo.members)) &&
          p.items.some((it) => hasAffinityBetweenMembers(it.members, solo.members))
      );
    const compatPods2 =
      affPods.length > 0
        ? affPods
        : pods
            .map((p, idx) => ({ p, idx }))
            .filter(({ p }) => podTotalMembers(p.items) === 2 && p.items.every((it) => areMembersCompatible(it.members, solo.members)));
    if (compatPods2.length > 0) {
      const chosen = pickCandidate(compatPods2, randomize).idx;
      pods[chosen].items.push(solo);
      pods[chosen].label = 'שלישייה';
      continue;
    }

    const compatMultis = baseMultiTeams.filter(
      (mt) => (attachedToMulti.get(mt.id)?.length || 0) < 2 && areMembersCompatible(mt.members, solo.members)
    );
    if (compatMultis.length > 0) {
      const chosenMulti = pickCandidate(compatMultis, randomize);
      const list = attachedToMulti.get(chosenMulti.id) || [];
      list.push(solo);
      attachedToMulti.set(chosenMulti.id, list);
      continue;
    }

    const compatPods3 = pods
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => podTotalMembers(p.items) === 3 && p.items.every((it) => areMembersCompatible(it.members, solo.members)));
    if (compatPods3.length > 0) {
      const chosen3 = pickCandidate(compatPods3, randomize).idx;
      pods[chosen3].items.push(solo);
      pods[chosen3].label = 'רביעייה';
      continue;
    }
    unattached.push(solo);
  }

  let podSeq = 1;
  const resultMulti: Team[] = baseMultiTeams.flatMap((mt) => {
    const buddies = attachedToMulti.get(mt.id);
    if (!buddies?.length) return [mt];
    const total = mt.members.length + buddies.length;
    const kind = total === 3 ? 'שלישייה' : total === 4 ? 'רביעייה' : `קבוצה (${total})`;
    const label = `קבוצה ${podSeq++} (${kind} · ציוות משולב)`;
    return [{ ...mt, buddyGroup: label }, ...buddies.map((b) => ({ ...b, buddyGroup: label }))];
  });

  const resultPods: Team[] = [];
  pods.forEach((pod) => {
    const count = podTotalMembers(pod.items);
    const kind = count === 2 ? 'זוג' : count === 3 ? 'שלישייה' : count === 4 ? 'רביעייה' : `קבוצה (${count})`;
    const groupText = `קבוצה ${podSeq++} (${kind} · ${pod.label})`;
    pod.items.forEach((team) => {
      const warnings = [...(team.warnings || []), ...(pod.warn ? [pod.warn] : [])];
      resultPods.push({ ...team, buddyGroup: groupText, warnings: warnings.length ? warnings : undefined });
    });
  });

  const resultSoloFallback = unattached.map((solo) => ({
    ...solo,
    buddyGroup: undefined,
    warnings: [...(solo.warnings || []), 'משתתף יחיד — נדרש ציוות לקבוצה (2+ משתתפים)'],
  }));

  return [...resultMulti, ...resultPods, ...resultSoloFallback];
};
