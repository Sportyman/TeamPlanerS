import {
  ClubWeatherConfig,
  HourlyMarinePoint,
  SeaAlertEvaluation,
  SeaTrendNotice,
} from '../../types/weather';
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
  maxWaveCm?: number;
  maxWindSpeed?: number;
  evaluationStatus?: SeaAlertEvaluation['status'];
  flaggedTrends?: SeaTrendNotice[];
}): HourlyMetricTrend[] => {
  const {
    hourlyWindow,
    windUnit,
    maxWaveCm,
    maxWindSpeed,
    evaluationStatus,
    flaggedTrends = [],
  } = params;
  if (hourlyWindow.length < 2) return [];

  const waveVals = hourlyWindow.map((p) => p.waveHeightCm).filter((v): v is number => v !== null);
  const windVals = hourlyWindow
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

  if (flaggedWave) {
    result.push({
      metric: 'WAVE',
      direction: flaggedWave.direction,
      shortLabel: flaggedWave.direction === 'RISING' ? 'גלים בעלייה' : 'גלים בירידה',
      withinAllowedLimit,
    });
  } else if (waveVals.length >= 2) {
    const diff = waveVals[waveVals.length - 1] - waveVals[0];
    if (Math.abs(diff) >= 8) {
      const direction = diff > 0 ? 'RISING' : 'FALLING';
      result.push({
        metric: 'WAVE',
        direction,
        shortLabel: direction === 'RISING' ? 'גלים בעלייה' : 'גלים בירידה',
        withinAllowedLimit,
      });
    }
  }

  if (flaggedWind) {
    result.push({
      metric: 'WIND',
      direction: flaggedWind.direction,
      shortLabel: flaggedWind.direction === 'RISING' ? 'רוח מתחזקת' : 'רוח נחלשת',
      withinAllowedLimit,
    });
  } else if (windVals.length >= 2) {
    const minDelta = windUnit === 'KN' ? 2 : 3.5;
    const diff = windVals[windVals.length - 1] - windVals[0];
    if (Math.abs(diff) >= minDelta) {
      const direction = diff > 0 ? 'RISING' : 'FALLING';
      result.push({
        metric: 'WIND',
        direction,
        shortLabel: direction === 'RISING' ? 'רוח מתחזקת' : 'רוח נחלשת',
        withinAllowedLimit,
      });
    }
  }

  return result;
};
