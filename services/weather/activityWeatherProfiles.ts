import { BoatDefinition, Club } from '../../types';
import { getClubCapabilities, ClubDomainKind } from '../clubCapabilitiesService';
import { WindUnit } from '../../types/weather';

export interface ActivityWeatherProfile {
  kind: ClubDomainKind;
  usesWaves: boolean;
  usesWind: boolean;
  flatSeaMaxWaveCm: number;
  waveMinMeaningfulDeltaCm: number;
  windMinMeaningfulDeltaKmh: number;
  windMinMeaningfulDeltaKn: number;
  approachThresholdRatio: number;
  minStepConsistency: number;
  minRSquared: number;
}

const PROFILES: Record<ClubDomainKind, ActivityWeatherProfile> = {
  KAYAK: {
    kind: 'KAYAK',
    usesWaves: true,
    usesWind: true,
    flatSeaMaxWaveCm: 20,
    waveMinMeaningfulDeltaCm: 15,
    windMinMeaningfulDeltaKmh: 6,
    windMinMeaningfulDeltaKn: 3.5,
    approachThresholdRatio: 0.65,
    minStepConsistency: 0.6,
    minRSquared: 0.45,
  },
  SAILING: {
    kind: 'SAILING',
    usesWaves: true,
    usesWind: true,
    flatSeaMaxWaveCm: 20,
    waveMinMeaningfulDeltaCm: 20,
    windMinMeaningfulDeltaKmh: 6,
    windMinMeaningfulDeltaKn: 3.5,
    approachThresholdRatio: 0.65,
    minStepConsistency: 0.6,
    minRSquared: 0.45,
  },
  GENERIC: {
    kind: 'GENERIC',
    usesWaves: true,
    usesWind: true,
    flatSeaMaxWaveCm: 20,
    waveMinMeaningfulDeltaCm: 15,
    windMinMeaningfulDeltaKmh: 6,
    windMinMeaningfulDeltaKn: 3.5,
    approachThresholdRatio: 0.65,
    minStepConsistency: 0.6,
    minRSquared: 0.45,
  },
};

export const resolveActivityWeatherProfile = (
  club?: Pick<Club, 'id' | 'label' | 'domainId'> | null,
  boatDefinitions?: BoatDefinition[]
): ActivityWeatherProfile => {
  const { domain } = getClubCapabilities(club, boatDefinitions);
  return PROFILES[domain];
};

export const getWindMinDelta = (profile: ActivityWeatherProfile, unit: WindUnit): number =>
  unit === 'KN' ? profile.windMinMeaningfulDeltaKn : profile.windMinMeaningfulDeltaKmh;
