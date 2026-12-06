import { BoatDefinition, BoatInventory, Person, SessionState } from '../../types';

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

export const syncSessionTeamsRoster = (
  current: SessionState,
  effectivePeople: Person[],
  presentIds: string[]
): { changed: boolean; nextTeams: SessionState['teams'] } => {
  const peopleMap = new Map(effectivePeople.map((p) => [p.id, p]));
  const presentSet = new Set(presentIds);
  let changed = false;

  const nextTeams = current.teams.map((team) => {
    const filteredMembers = team.members.filter((m) => {
      if (presentSet.has(m.id)) return true;
      changed = true;
      return false;
    });

    const updatedMembers = filteredMembers.map((m) => {
      const fresh = peopleMap.get(m.id);
      if (!fresh) return m;
      if (
        fresh.role !== m.role ||
        Boolean(fresh.isSkipper) !== Boolean(m.isSkipper) ||
        fresh.name !== m.name
      ) {
        changed = true;
        return {
          ...m,
          role: fresh.role,
          isSkipper: fresh.isSkipper,
          name: fresh.name,
          tags: fresh.tags,
        };
      }
      return m;
    });

    return { ...team, members: updatedMembers };
  });

  return { changed, nextTeams };
};
