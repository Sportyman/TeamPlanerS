import { ClubWeatherConfig, HourlyMarinePoint, SeaTrendNotice } from '../../types/weather';
import { ActivityWeatherProfile, getWindMinDelta } from './activityWeatherProfiles';
import { evaluateConsistentTrend, NumericSeriesPoint } from './seaRegression';
import { formatWindUnitLabel, toWindUnitValue } from './weatherDefaults';

const detectSessionMetricTrend = (params: {
  sessionPoints: NumericSeriesPoint[];
  postPoints: NumericSeriesPoint[];
  threshold: number;
  minDelta: number;
  profile: ActivityWeatherProfile;
  metric: 'WAVE' | 'WIND';
  unitLabel: string;
}): SeaTrendNotice | null => {
  const { sessionPoints, postPoints, threshold, minDelta, profile, metric, unitLabel } = params;
  if (threshold <= 0) return null;

  const evalTrend = evaluateConsistentTrend({
    points: sessionPoints,
    minDelta,
    minStepConsistency: profile.minStepConsistency,
    minRSquared: profile.minRSquared,
    stepEpsilon: metric === 'WAVE' ? 1.5 : 0.25,
  });

  const label = metric === 'WAVE' ? 'בגובה הגלים' : 'בעוצמת הרוח';
  const cautionThreshold = threshold * 0.85;
  const approachFloor = threshold * profile.approachThresholdRatio;

  if (evalTrend) {
    if (evalTrend.direction === 'RISING' && evalTrend.peakVal >= approachFloor) {
      const crossesLimit = evalTrend.startVal <= threshold && evalTrend.peakVal > threshold;
      const entersCaution = evalTrend.peakVal >= cautionThreshold;
      const tail = crossesLimit
        ? `חוצה את הסף (${threshold} ${unitLabel}) ומסכן את הפעילות`
        : entersCaution
        ? 'מתקרב לרמה גבולית לקראת סוף הפעילות'
        : 'בעלייה מורגשת במהלך הפעילות (בטווח המותר)';

      return {
        metric,
        direction: 'RISING',
        impact: entersCaution ? 'ENDANGERS' : 'ENABLES',
        message: `מגמת עלייה ${label} (${evalTrend.startVal}→${evalTrend.endVal} ${unitLabel}) — ${tail}`,
      };
    }

    if (evalTrend.direction === 'FALLING' && evalTrend.peakVal >= approachFloor) {
      const dropsBelowLimit = evalTrend.startVal > threshold && evalTrend.endVal <= threshold;
      const tail = dropsBelowLimit
        ? 'יורד מתחת לסף ומאפשר את קיום הפעילות'
        : 'התנאים נרגעים בהדרגה לאורך הפעילות';

      return {
        metric,
        direction: 'FALLING',
        impact: 'ENABLES',
        message: `מגמת ירידה ${label} (${evalTrend.startVal}→${evalTrend.endVal} ${unitLabel}) — ${tail}`,
      };
    }
  }

  // Only flag after-hours jump if session itself stayed below limit and right afterward crosses threshold
  if (sessionPoints.length > 0 && postPoints.length > 0) {
    const sessionMax = Math.max(...sessionPoints.map((p) => p.val));
    const postMax = Math.max(...postPoints.map((p) => p.val));
    if (sessionMax <= threshold && postMax > threshold && postMax - sessionMax >= minDelta * 0.75) {
      return {
        metric,
        direction: 'RISING',
        impact: 'ENDANGERS',
        message: `לאחר שעות הפעילות צפויה עלייה ${label} מעבר לסף (${postMax} ${unitLabel}) — מומלץ לסיים בזמן`,
      };
    }
  }

  return null;
};

export const analyzeSeaConditionsTrends = (params: {
  dayPoints: HourlyMarinePoint[];
  startH: number;
  endH: number;
  config: ClubWeatherConfig;
  profile: ActivityWeatherProfile;
}): SeaTrendNotice[] => {
  const { dayPoints, startH, endH, config, profile } = params;
  const sessionRaw = dayPoints.filter((p) => {
    const h = Number(p.isoHour.slice(11, 13));
    return h >= startH && h <= endH;
  });
  const postRaw = dayPoints.filter((p) => {
    const h = Number(p.isoHour.slice(11, 13));
    return h > endH && h <= Math.min(23, endH + 2);
  });

  if (sessionRaw.length < 2) return [];

  const toSeries = (pts: HourlyMarinePoint[], extract: (p: HourlyMarinePoint) => number | null): NumericSeriesPoint[] =>
    pts
      .map((p) => ({ x: Number(p.isoHour.slice(11, 13)), val: extract(p) }))
      .filter((s): s is NumericSeriesPoint => s.val !== null);

  const notices: SeaTrendNotice[] = [];

  if (profile.usesWaves) {
    const waveTrend = detectSessionMetricTrend({
      sessionPoints: toSeries(sessionRaw, (p) => p.waveHeightCm),
      postPoints: toSeries(postRaw, (p) => p.waveHeightCm),
      threshold: config.maxWaveCm,
      minDelta: profile.waveMinMeaningfulDeltaCm,
      profile,
      metric: 'WAVE',
      unitLabel: 'ס"מ',
    });
    if (waveTrend) notices.push(waveTrend);
  }

  if (profile.usesWind) {
    const windTrend = detectSessionMetricTrend({
      sessionPoints: toSeries(sessionRaw, (p) => toWindUnitValue(p.windSpeedKmh, config.windUnit)),
      postPoints: toSeries(postRaw, (p) => toWindUnitValue(p.windSpeedKmh, config.windUnit)),
      threshold: config.maxWindSpeed,
      minDelta: getWindMinDelta(profile, config.windUnit),
      profile,
      metric: 'WIND',
      unitLabel: formatWindUnitLabel(config.windUnit),
    });
    if (windTrend) notices.push(windTrend);
  }

  return notices;
};
