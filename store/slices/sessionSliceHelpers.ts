import { BoatDefinition, BoatInventory, Person, SessionState } from '../../types';
import { addLog } from '../../services/logging/systemLogger';

export const INITIAL_EMPTY_SESSION: SessionState = {
  inventory: {},
  presentPersonIds: [],
  teams: [],
};

export const createInitialInventory = (defs: BoatDefinition[]): BoatInventory => {
  const inv: BoatInventory = {};
  defs.forEach((d) => {
    inv[d.id] = d.defaultCount;
  });
  return inv;
};

export const computePairingDirtyAfterAttendance = (
  session: SessionState | undefined,
  nextPresentIds: string[]
): boolean => {
  if (!session || session.teams.length === 0) return false;
  const seatedIds = new Set<string>();
  session.teams.forEach((team) => team.members.forEach((m) => seatedIds.add(m.id)));
  const presentSet = new Set(nextPresentIds);
  if (seatedIds.size !== presentSet.size) return true;
  for (const id of presentSet) {
    if (!seatedIds.has(id)) return true;
  }
  return false;
};

export interface ClubSyncCapabilities {
  usesSkippers?: boolean;
  usesBoatPreference?: boolean;
}

export const syncSessionTeamsRoster = (
  current: SessionState,
  effectivePeople: Person[],
  presentIds?: string[],
  capabilities?: ClubSyncCapabilities
): { teamsUpdated: boolean; requiresRepairing: boolean; nextTeams: SessionState['teams'] } => {
  const peopleMap = new Map(effectivePeople.map((p) => [p.id, p]));
  const presentSet = presentIds ? new Set(presentIds) : null;
  const checkSkipper = capabilities?.usesSkippers !== false;
  const checkBoatPref = capabilities?.usesBoatPreference !== false;
  let teamsUpdated = false;
  let requiresRepairing = false;
  let removedCount = 0;
  let roleOrSkipperChangedCount = 0;

  const nextTeams = current.teams.map((team) => {
    const filteredMembers = presentSet
      ? team.members.filter((m) => {
          if (presentSet.has(m.id)) return true;
          teamsUpdated = true;
          requiresRepairing = true;
          removedCount++;
          return false;
        })
      : team.members;

    const updatedMembers = filteredMembers.map((m) => {
      const fresh = peopleMap.get(m.id);
      if (!fresh) return m;
      const expectedSkipper = checkSkipper ? Boolean(fresh.isSkipper) : false;
      const skipperDiff = checkSkipper && Boolean(fresh.isSkipper) !== Boolean(m.isSkipper);
      const boatPrefDiff = checkBoatPref && (fresh.preferredBoatType || '') !== (m.preferredBoatType || '');
      const structuralChanged = fresh.role !== m.role || skipperDiff || boatPrefDiff;
      const cosmeticChanged =
        fresh.name !== m.name ||
        (!checkSkipper && Boolean(m.isSkipper) !== expectedSkipper);

      if (structuralChanged || cosmeticChanged) {
        teamsUpdated = true;
        if (structuralChanged) {
          requiresRepairing = true;
          roleOrSkipperChangedCount++;
        }
        return {
          ...m,
          role: fresh.role,
          isSkipper: expectedSkipper,
          preferredBoatType: fresh.preferredBoatType,
          name: fresh.name,
          tags: fresh.tags,
        };
      }
      return m;
    });

    return { ...team, members: updatedMembers };
  });

  if (requiresRepairing) {
    addLog('Live session roster requires re-pairing', 'STATE', {
      removedCount,
      roleOrSkipperChangedCount,
    });
  }

  return { teamsUpdated, requiresRepairing, nextTeams };
};
