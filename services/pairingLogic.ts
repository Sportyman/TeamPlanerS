import { BoatDefinition, BoatInventory, DefaultBoatTypes, Person, Role, Team } from '../types';
import {
  buildClusters,
  groupTeamsIntoWaterPods,
  PairingCluster,
  personRequiresDouble,
} from './pairingHelpers';
import { allocateMultiSeatBoat } from './pairing/multiSeatAllocator';

const newId = () => Math.random().toString(36).slice(2, 11);

const shuffleClusters = (arr: PairingCluster[]): PairingCluster[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const generateSmartPairings = (
  people: Person[],
  inventory: BoatInventory,
  boatDefinitions: BoatDefinition[],
  options?: { randomize?: boolean }
): Team[] => {
  if (!people?.length || !boatDefinitions?.length) return [];
  const randomize = Boolean(options?.randomize);

  const multiTeams: Team[] = [];
  const singleTeams: Team[] = [];
  const currentInventory = { ...inventory };
  const sortedDefs = [...boatDefinitions].sort((a, b) =>
    b.capacity !== a.capacity ? b.capacity - a.capacity : a.isStable === b.isStable ? 0 : a.isStable ? 1 : -1
  );

  const useBoat = (boatId: string) => {
    if ((currentInventory[boatId] || 0) > 0) {
      currentInventory[boatId] -= 1;
      return true;
    }
    return false;
  };

  let allClusters = buildClusters(people);

  // 1. PRIVATE craft first (grouped later via groupTeamsIntoWaterPods so nobody goes out alone)
  const privateDef = sortedDefs.find((b) => b.id === DefaultBoatTypes.PRIVATE);
  if (privateDef && (currentInventory[privateDef.id] || 0) > 0) {
    const remaining: PairingCluster[] = [];
    for (const c of allClusters) {
      if (c.requiresPrivate && useBoat(privateDef.id)) {
        singleTeams.push({ id: newId(), members: c.members, boatType: privateDef.id, boatCount: 1 });
      } else {
        remaining.push(c);
      }
    }
    allClusters = remaining;
  }

  const rawCaptains = allClusters.filter((c) => c.hasVolunteer);
  const captainClusters = randomize
    ? shuffleClusters(rawCaptains)
    : rawCaptains.sort((a, b) => b.totalRank - a.totalRank);

  const isExplicitDoubleCluster = (c: PairingCluster) => c.size > 1 || c.members.some(personRequiresDouble);
  const rawPassengers = allClusters.filter((c) => !c.hasVolunteer);
  const passengerClusters = randomize
    ? [...shuffleClusters(rawPassengers.filter(isExplicitDoubleCluster)), ...shuffleClusters(rawPassengers.filter((c) => !isExplicitDoubleCluster(c)))]
    : rawPassengers.sort((a, b) => {
        const aDouble = isExplicitDoubleCluster(a) ? 0 : 1;
        const bDouble = isExplicitDoubleCluster(b) ? 0 : 1;
        return aDouble !== bDouble ? aDouble - bDouble : a.totalRank - b.totalRank;
      });

  const fillMultiBoat = (boatDef: BoatDefinition, strictExplicitDoubles: boolean): boolean => {
    const team = allocateMultiSeatBoat({
      boatDef,
      availableCount: currentInventory[boatDef.id] || 0,
      strictExplicitDoubles,
      captainClusters,
      passengerClusters,
      createId: newId,
      randomize,
    });
    if (!team) return false;
    multiTeams.push(team);
    useBoat(boatDef.id);
    return true;
  };

  // 2. Multi-seat boats (prioritizing explicit doubles in kayak mode so singles remain free for single paddlers)
  for (const boatDef of sortedDefs.filter((b) => b.capacity > 1)) {
    while ((currentInventory[boatDef.id] || 0) > 0 && fillMultiBoat(boatDef, true)) { /* allocate */ }
  }

  // 3. Single-seat boats (including mustPairWith clusters sharing a buddyGroup)
  const leftovers = [...captainClusters, ...passengerClusters];
  let clusterPodSeq = 1;
  for (const boatDef of sortedDefs.filter((b) => b.capacity === 1 && b.id !== DefaultBoatTypes.PRIVATE)) {
    while ((currentInventory[boatDef.id] || 0) > 0 && leftovers.length > 0) {
      let idx = leftovers.findIndex(
        (c) => (c.size === 1 ? c.prefersSingle : !c.members.some(personRequiresDouble)) &&
          c.size <= (currentInventory[boatDef.id] || 0) &&
          !c.members.some((m) => m.role === Role.UNASSIGNED)
      );
      if (idx === -1) {
        idx = leftovers.findIndex(
          (c) => c.size <= (currentInventory[boatDef.id] || 0) &&
            !c.members.some((m) => m.role === Role.UNASSIGNED) &&
            !c.members.some(personRequiresDouble)
        );
      }
      if (idx === -1) break;

      const cluster = leftovers.splice(idx, 1)[0];
      const clusterTag = cluster.size >= 2 ? `cluster-pod-${clusterPodSeq++}` : undefined;
      cluster.members.forEach((member) => {
        const isBeginnerSingle = (member.rank || 0) <= 2 && member.role !== Role.VOLUNTEER && member.role !== Role.INSTRUCTOR && !boatDef.isStable;
        singleTeams.push({
          id: newId(),
          members: [member],
          boatType: boatDef.id,
          boatCount: 1,
          ...(clusterTag ? { buddyGroup: clusterTag } : {}),
          warnings: isBeginnerSingle ? ['חותר מתחיל בקיאק יחיד'] : undefined,
        });
        useBoat(boatDef.id);
      });
    }
  }

  // 4. Fallback: if unused 2+ seat boats remain and compatible unassigned people remain, seat them instead of leaving idle inventory
  if (leftovers.length > 0) {
    captainClusters.length = 0;
    passengerClusters.length = 0;
    leftovers.forEach((c) => {
      if (c.members.some((m) => m.role === Role.UNASSIGNED)) return;
      if (c.hasVolunteer) captainClusters.push(c);
      else passengerClusters.push(c);
    });
    const assignedInFallback = new Set<string>();
    for (const boatDef of sortedDefs.filter((b) => b.capacity > 1)) {
      while ((currentInventory[boatDef.id] || 0) > 0 && fillMultiBoat(boatDef, false)) {
        const lastTeam = multiTeams[multiTeams.length - 1];
        lastTeam?.members.forEach((m) => assignedInFallback.add(m.id));
      }
    }
    for (let i = leftovers.length - 1; i >= 0; i--) {
      if (leftovers[i].members.every((m) => assignedInFallback.has(m.id))) leftovers.splice(i, 1);
    }
  }

  const groupedWaterTeams = groupTeamsIntoWaterPods(multiTeams, singleTeams, { randomize });
  const unassigned: Team[] = leftovers.flatMap((cluster) =>
    cluster.members.map((p) => ({
      id: newId(), members: [p], boatType: 'UNKNOWN', boatCount: 0,
      warnings: [
        p.role === Role.UNASSIGNED
          ? 'טרם הוגדר תפקיד (חבר / מתנדב)'
          : personRequiresDouble(p)
          ? 'נדרש קיאק זוגי + מתנדב / מדריך'
          : 'אין ציוד פנוי (או מגבלת התאמה)',
      ],
    }))
  );

  return [...groupedWaterTeams, ...unassigned];
};
