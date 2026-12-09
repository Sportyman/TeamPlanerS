import { BoatDefinition, Person, Role, Team } from '../../types';
import {
  hasAffinityWithTeam,
  isClusterCompatible,
  PairingCluster,
  personRequiresDouble,
} from '../pairingHelpers';

const pickMatchingIndex = <T,>(
  items: T[],
  predicate: (item: T) => boolean,
  randomize?: boolean
): number => {
  if (!randomize) return items.findIndex(predicate);
  const matches: number[] = [];
  items.forEach((item, idx) => {
    if (predicate(item)) matches.push(idx);
  });
  if (matches.length === 0) return -1;
  return matches[Math.floor(Math.random() * matches.length)];
};

export const allocateMultiSeatBoat = (params: {
  boatDef: BoatDefinition;
  availableCount: number;
  strictExplicitDoubles: boolean;
  captainClusters: PairingCluster[];
  passengerClusters: PairingCluster[];
  createId: () => string;
  randomize?: boolean;
}): Team | null => {
  const { boatDef, availableCount, strictExplicitDoubles, captainClusters, passengerClusters, createId, randomize } = params;
  const reqSkippers = boatDef.minSkippers || 0;
  const isKayakDouble = strictExplicitDoubles && boatDef.capacity === 2 && reqSkippers === 0;
  const isExplicitDouble = (c: PairingCluster) => c.size > 1 || c.members.some(personRequiresDouble);

  const remainingTotal =
    captainClusters.reduce((s, c) => s + c.size, 0) + passengerClusters.reduce((s, c) => s + c.size, 0);
  const shouldHoldOneSeat =
    !isKayakDouble && boatDef.capacity > 2 && availableCount >= 2 && remainingTotal > boatDef.capacity && remainingTotal % boatDef.capacity === 1;
  let remainingCap = shouldHoldOneSeat ? Math.max(2, boatDef.capacity - 1) : boatDef.capacity;

  const teamMembers: Person[] = [];
  let skipperCount = 0;

  const pickCaptainIdx = (): number => {
    if (reqSkippers > 0) {
      const skipIdx = pickMatchingIndex(captainClusters, (c) => c.size <= remainingCap && c.skipperCount > 0 && !c.prefersSingle, randomize);
      if (skipIdx !== -1) return skipIdx;
      const skipAny = pickMatchingIndex(captainClusters, (c) => c.size <= remainingCap && c.skipperCount > 0, randomize);
      if (skipAny !== -1) return skipAny;
    }
    if (isKayakDouble) {
      const volIdx = pickMatchingIndex(
        captainClusters,
        (c) =>
          c.size <= remainingCap &&
          !c.prefersSingle &&
          passengerClusters.some((p) => p.size <= remainingCap - c.size && isExplicitDouble(p) && isClusterCompatible(p, c.members)),
        randomize
      );
      if (volIdx !== -1) return volIdx;
      return pickMatchingIndex(captainClusters, (c) => c.size <= remainingCap && isExplicitDouble(c), randomize);
    }
    const nonSingle = pickMatchingIndex(captainClusters, (c) => c.size <= remainingCap && !c.prefersSingle, randomize);
    return nonSingle !== -1 ? nonSingle : pickMatchingIndex(captainClusters, (c) => c.size <= remainingCap, randomize);
  };

  const capIdx = pickCaptainIdx();
  if (capIdx !== -1) {
    const cap = captainClusters.splice(capIdx, 1)[0];
    teamMembers.push(...cap.members);
    remainingCap -= cap.size;
    skipperCount += cap.skipperCount;
  } else if (!isKayakDouble && passengerClusters.some((c) => c.size <= remainingCap && !c.members.some((m) => m.role === Role.UNASSIGNED))) {
    const bestPassIdx = randomize
      ? pickMatchingIndex(passengerClusters, (c) => c.size <= remainingCap && !c.members.some((m) => m.role === Role.UNASSIGNED), true)
      : passengerClusters.reduce(
          (best, c, idx, arr) =>
            c.size <= remainingCap && !c.members.some((m) => m.role === Role.UNASSIGNED) && (best === -1 || c.totalRank > arr[best].totalRank) ? idx : best,
          -1
        );
    if (bestPassIdx === -1) return null;
    const pass = passengerClusters.splice(bestPassIdx, 1)[0];
    teamMembers.push(...pass.members);
    remainingCap -= pass.size;
  } else if (isKayakDouble && passengerClusters.some((c) => c.size > 1 && c.size <= remainingCap)) {
    const expIdx = pickMatchingIndex(passengerClusters, (c) => c.size > 1 && c.size <= remainingCap, randomize);
    const pass = passengerClusters.splice(expIdx, 1)[0];
    teamMembers.push(...pass.members);
    remainingCap -= pass.size;
  } else {
    return null;
  }

  while (remainingCap > 0) {
    const passFilter = (c: PairingCluster) =>
      c.size <= remainingCap && isClusterCompatible(c, teamMembers) && (!isKayakDouble || isExplicitDouble(c));
    let passIdx = pickMatchingIndex(passengerClusters, (c) => passFilter(c) && hasAffinityWithTeam(c, teamMembers), randomize);
    if (passIdx === -1) passIdx = pickMatchingIndex(passengerClusters, (c) => passFilter(c) && !c.prefersSingle, randomize);
    if (passIdx === -1 && !isKayakDouble) passIdx = pickMatchingIndex(passengerClusters, passFilter, randomize);

    if (passIdx !== -1) {
      const pass = passengerClusters.splice(passIdx, 1)[0];
      teamMembers.push(...pass.members);
      remainingCap -= pass.size;
      skipperCount += pass.skipperCount;
      continue;
    }

    const needSkip = reqSkippers > 0 && skipperCount < reqSkippers;
    let extraIdx = needSkip
      ? pickMatchingIndex(captainClusters, (c) => c.size <= remainingCap && c.skipperCount > 0 && isClusterCompatible(c, teamMembers), randomize)
      : -1;
    if (extraIdx === -1 && !isKayakDouble) {
      extraIdx = pickMatchingIndex(captainClusters, (c) => c.size <= remainingCap && !c.prefersSingle && isClusterCompatible(c, teamMembers), randomize);
    }
    if (extraIdx === -1 && isKayakDouble) {
      extraIdx = pickMatchingIndex(captainClusters, (c) => c.size <= remainingCap && isExplicitDouble(c) && isClusterCompatible(c, teamMembers), randomize);
    }
    if (extraIdx === -1 && teamMembers.length === 1 && !isKayakDouble) {
      extraIdx = pickMatchingIndex(captainClusters, (c) => c.size <= remainingCap && isClusterCompatible(c, teamMembers), randomize);
    }
    if (extraIdx !== -1) {
      const extra = captainClusters.splice(extraIdx, 1)[0];
      teamMembers.push(...extra.members);
      remainingCap -= extra.size;
      skipperCount += extra.skipperCount;
      continue;
    }
    break;
  }

  const warnings: string[] = [];
  if (!teamMembers.some((m) => m.role === Role.VOLUNTEER || m.role === Role.INSTRUCTOR)) warnings.push('צוות ללא מתנדב');
  if (reqSkippers > 0 && skipperCount < reqSkippers) warnings.push('חסר סקיפר בסירה');

  return { id: createId(), members: teamMembers, boatType: boatDef.id, boatCount: 1, warnings: warnings.length ? warnings : undefined };
};
