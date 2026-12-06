import {
  ClubWeatherConfig,
  HourlyMarinePoint,
  SeaAlertEvaluation,
  SeaTrendNotice,
} from '../../types/weather';
import {
  ActivityWeatherProfile,
  getWindMinDelta,
  resolveActivityWeatherProfile,
} from './activityWeatherProfiles';
import { evaluateConsistentTrend, NumericSeriesPoint } from './seaRegression';
import { toWindUnitValue } from './weatherDefaults';

export interface HourlyMetricTrend {
  metric: 'WAVE' | 'WIND';
  direction: 'RISING' | 'FALLING';
  shortLabel: string;
  withinAllowedLimit: boolean;
}

export const summarizeHourlyWindowTrends = (params: {
  hourlyWindow: HourlyMarinePoint[];
  windUnit: ClubWeatherConfig['windUnit'];
  startH?: number;
  endH?: number;
  maxWaveCm?: number;
  maxWindSpeed?: number;
  evaluationStatus?: SeaAlertEvaluation['status'];
  flaggedTrends?: SeaTrendNotice[];
  profile?: ActivityWeatherProfile;
}): HourlyMetricTrend[] => {
  const {
    hourlyWindow,
    windUnit,
    startH,
    endH,
    maxWaveCm,
    maxWindSpeed,
    evaluationStatus,
    flaggedTrends = [],
    profile = resolveActivityWeatherProfile(),
  } = params;
  if (hourlyWindow.length < 2) return [];

  const sessionPoints =
    startH !== undefined && endH !== undefined
      ? hourlyWindow.filter((p) => {
          const h = Number(p.isoHour.slice(11, 13));
          return h >= startH && h <= endH;
        })
      : hourlyWindow;
  const activePts = sessionPoints.length >= 2 ? sessionPoints : hourlyWindow;

  const waveVals = activePts.map((p) => p.waveHeightCm).filter((v): v is number => v !== null);
  const windVals = activePts
    .map((p) => toWindUnitValue(p.windSpeedKmh, windUnit))
    .filter((v): v is number => v !== null);

  const peakWave = waveVals.length ? Math.max(...waveVals) : null;
  const peakWind = windVals.length ? Math.max(...windVals) : null;
  const wavesOk = maxWaveCm === undefined || peakWave === null || peakWave <= maxWaveCm;
  const windOk = maxWindSpeed === undefined || peakWind === null || peakWind <= maxWindSpeed;
  const withinAllowedLimit = wavesOk && windOk && evaluationStatus !== 'EXCEEDED';

  const result: HourlyMetricTrend[] = [];
  const flaggedWave = flaggedTrends.find((t) => t.metric === 'WAVE');
  const flaggedWind = flaggedTrends.find((t) => t.metric === 'WIND');

  const toSeries = (extract: (p: HourlyMarinePoint) => number | null): NumericSeriesPoint[] =>
    activePts
      .map((p) => ({ x: Number(p.isoHour.slice(11, 13)), val: extract(p) }))
      .filter((s): s is NumericSeriesPoint => s.val !== null);

  if (profile.usesWaves) {
    if (flaggedWave) {
      result.push({
        metric: 'WAVE',
        direction: flaggedWave.direction,
        shortLabel: flaggedWave.direction === 'RISING' ? 'גלים בעלייה' : 'גלים בירידה',
        withinAllowedLimit,
      });
    } else {
      const waveEval = evaluateConsistentTrend({
        points: toSeries((p) => p.waveHeightCm),
        minDelta: profile.waveMinMeaningfulDeltaCm,
        minStepConsistency: profile.minStepConsistency,
        minRSquared: profile.minRSquared,
        stepEpsilon: 1.5,
      });
      const nearLimit = maxWaveCm === undefined || (waveEval !== null && waveEval.peakVal >= maxWaveCm * profile.approachThresholdRatio);
      if (waveEval && nearLimit) {
        result.push({
          metric: 'WAVE',
          direction: waveEval.direction,
          shortLabel: waveEval.direction === 'RISING' ? 'גלים בעלייה' : 'גלים בירידה',
          withinAllowedLimit,
        });
      }
    }
  }

  if (profile.usesWind) {
    if (flaggedWind) {
      result.push({
        metric: 'WIND',
        direction: flaggedWind.direction,
        shortLabel: flaggedWind.direction === 'RISING' ? 'רוח מתחזקת' : 'רוח נחלשת',
        withinAllowedLimit,
      });
    } else {
      const windEval = evaluateConsistentTrend({
        points: toSeries((p) => toWindUnitValue(p.windSpeedKmh, windUnit)),
        minDelta: getWindMinDelta(profile, windUnit),
        minStepConsistency: profile.minStepConsistency,
        minRSquared: profile.minRSquared,
        stepEpsilon: 0.25,
      });
      const nearLimit = maxWindSpeed === undefined || (windEval !== null && windEval.peakVal >= maxWindSpeed * profile.approachThresholdRatio);
      if (windEval && nearLimit) {
        result.push({
          metric: 'WIND',
          direction: windEval.direction,
          shortLabel: windEval.direction === 'RISING' ? 'רוח מתחזקת' : 'רוח נחלשת',
          withinAllowedLimit,
        });
      }
    }
  }

  return result;
};
