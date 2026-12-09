import { BoatDefinition, BoatInventory, Person, Team } from '../../types';
import { generateSmartPairings } from '../pairingLogic';

export interface RemixPairingResult {
  changed: boolean;
  teams: Team[];
}

const getTeamSignature = (team: Team): string => {
  const memberIds = team.members
    .map((m) => m.id)
    .sort()
    .join(',');
  return `${team.boatType || 'UNKNOWN'}:${memberIds}`;
};

export const getPairingSignature = (teams: Team[]): string => {
  const podMap = new Map<string, string[]>();
  const standalone: string[] = [];

  teams.forEach((team) => {
    if (team.members.length === 0) return;
    const sig = getTeamSignature(team);
    const rawPod = (team.buddyGroup || '').trim();
    const isPod = Boolean(rawPod) && rawPod !== 'קיאק יחיד בודד';
    if (isPod) {
      const list = podMap.get(rawPod) || [];
      list.push(sig);
      podMap.set(rawPod, list);
    } else {
      standalone.push(`single(${sig})`);
    }
  });

  const groupParts: string[] = [...standalone];
  podMap.forEach((craftSigs) => {
    groupParts.push(`pod(${craftSigs.sort().join('+')})`);
  });
  return groupParts.sort().join('|');
};

const getPairingPenalty = (teams: Team[]): { unassigned: number; warnings: number } => {
  let unassigned = 0;
  let warnings = 0;
  teams.forEach((t) => {
    if (!t.boatType || t.boatType === 'UNKNOWN') unassigned += t.members.length;
    warnings += t.warnings?.length || 0;
  });
  return { unassigned, warnings };
};

export const tryGenerateAlternativePairings = (
  people: Person[],
  inventory: BoatInventory,
  boatDefinitions: BoatDefinition[],
  currentTeams: Team[],
  maxAttempts = 24
): RemixPairingResult => {
  if (!people.length || !boatDefinitions.length) {
    return { changed: false, teams: currentTeams };
  }

  const currentSignature = getPairingSignature(currentTeams);
  const currentPenalty = getPairingPenalty(currentTeams);
  const baselineTeams = generateSmartPairings(people, inventory, boatDefinitions);
  const baselinePenalty = getPairingPenalty(baselineTeams);
  const maxAllowedUnassigned = Math.min(currentPenalty.unassigned, baselinePenalty.unassigned);
  const maxAllowedWarnings = Math.max(currentPenalty.warnings, baselinePenalty.warnings);

  for (let i = 0; i < maxAttempts; i++) {
    const candidate = generateSmartPairings(people, inventory, boatDefinitions, { randomize: true });
    const candPenalty = getPairingPenalty(candidate);
    if (candPenalty.unassigned > maxAllowedUnassigned) continue;
    if (candPenalty.warnings > maxAllowedWarnings) continue;
    if (getPairingSignature(candidate) !== currentSignature) {
      return { changed: true, teams: candidate };
    }
  }

  if (getPairingSignature(baselineTeams) !== currentSignature) {
    return { changed: true, teams: baselineTeams };
  }

  return { changed: false, teams: currentTeams };
};
