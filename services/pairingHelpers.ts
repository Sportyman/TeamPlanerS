import { DefaultBoatTypes, Person, Role, Team } from '../types';
import { groupTeamsIntoWaterPods } from './pairing/podGrouping';

export interface PairingCluster {
  id: string;
  members: Person[];
  hasVolunteer: boolean;
  skipperCount: number;
  totalRank: number;
  size: number;
  prefersSingle: boolean;
  requiresPrivate: boolean;
}

export const personRequiresPrivate = (p: Person): boolean =>
  p.preferredBoatType === DefaultBoatTypes.PRIVATE;

export const personRequiresDouble = (p: Person): boolean => {
  if (personRequiresPrivate(p)) return false;
  if (p.preferredBoatType === DefaultBoatTypes.DOUBLE) return true;
  return (p.tags || []).some((t) => t.includes('קיאק זוגי') || t.includes('קייאק זוגי') || t.includes('זוגי'));
};

export const personPrefersSingle = (p: Person): boolean =>
  !personRequiresPrivate(p) &&
  !personRequiresDouble(p) &&
  (p.preferredBoatType === DefaultBoatTypes.SINGLE ||
    (p.tags || []).some((t) => t.includes('חותר עצמאי')));

export const buildClusters = (people: Person[]): PairingCluster[] => {
  const available = [...people];
  const clusters: PairingCluster[] = [];

  while (available.length > 0) {
    const root = available.shift()!;
    const members = [root];
    let changed = true;
    while (changed) {
      changed = false;
      for (const member of [...members]) {
        for (const tid of member.mustPairWith || []) {
          const idx = available.findIndex((p) => p.id === tid);
          if (idx !== -1) { members.push(available.splice(idx, 1)[0]); changed = true; }
        }
      }
      for (let i = 0; i < available.length; i++) {
        if ((available[i].mustPairWith || []).some((tid) => members.some((m) => m.id === tid))) {
          members.push(available.splice(i, 1)[0]);
          i--;
          changed = true;
        }
      }
    }
    clusters.push({
      id: `cluster-${root.id}`,
      members,
      hasVolunteer: members.some((m) => m.role === Role.VOLUNTEER || m.role === Role.INSTRUCTOR),
      skipperCount: members.filter((m) => m.isSkipper).length,
      totalRank: members.reduce((sum, m) => sum + (m.rank || 0), 0),
      size: members.length,
      prefersSingle: members.length === 1 && personPrefersSingle(members[0]),
      requiresPrivate: members.length === 1 && personRequiresPrivate(members[0]),
    });
  }
  return clusters;
};

export const areMembersCompatible = (membersA: Person[], membersB: Person[]): boolean => {
  for (const a of membersA) {
    for (const b of membersB) {
      if (a.cannotPairWith?.includes(b.id) || b.cannotPairWith?.includes(a.id)) return false;
      if (a.genderConstraint?.type !== 'NONE' && a.genderConstraint?.strength === 'MUST') {
        if (a.genderConstraint.type === 'MALE' && b.gender !== 'MALE') return false;
        if (a.genderConstraint.type === 'FEMALE' && b.gender !== 'FEMALE') return false;
      }
      if (b.genderConstraint?.type !== 'NONE' && b.genderConstraint?.strength === 'MUST') {
        if (b.genderConstraint.type === 'MALE' && a.gender !== 'MALE') return false;
        if (b.genderConstraint.type === 'FEMALE' && a.gender !== 'FEMALE') return false;
      }
    }
  }
  return true;
};

export const isClusterCompatible = (cluster: PairingCluster, currentMembers: Person[]): boolean =>
  areMembersCompatible(cluster.members, currentMembers);

export const hasAffinityBetweenMembers = (membersA: Person[], membersB: Person[]): boolean =>
  membersA.some((a) => a.preferPairWith?.some((id) => membersB.some((b) => b.id === id)) || a.mustPairWith?.some((id) => membersB.some((b) => b.id === id))) ||
  membersB.some((b) => b.preferPairWith?.some((id) => membersA.some((a) => a.id === id)) || b.mustPairWith?.some((id) => membersA.some((a) => a.id === id)));

export const hasAffinityWithTeam = (cluster: PairingCluster, teamMembers: Person[]): boolean =>
  hasAffinityBetweenMembers(cluster.members, teamMembers);

export { groupTeamsIntoWaterPods };

export const groupSingleKayaksIntoPods = (singleTeams: Team[]): Team[] =>
  groupTeamsIntoWaterPods([], singleTeams);
