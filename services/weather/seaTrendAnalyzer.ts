import { ClubWeatherConfig, HourlyMarinePoint, SeaTrendNotice } from '../../types/weather';
import { formatWindUnitLabel, toWindUnitValue } from './weatherDefaults';

interface SamplePoint {
  hour: number;
  val: number;
}

const detectMetricTrend = (params: {
  samples: SamplePoint[];
  startH: number;
  threshold: number;
  minSignificantDelta: number;
  metric: 'WAVE' | 'WIND';
  unitLabel: string;
}): SeaTrendNotice | null => {
  const { samples, startH, threshold, minSignificantDelta, metric, unitLabel } = params;
  if (samples.length < 2 || threshold <= 0) return null;

  let minSample = samples[0];
  let maxSample = samples[0];
  let minIdx = 0;
  let maxIdx = 0;

  samples.forEach((s, idx) => {
    if (s.val < minSample.val) {
      minSample = s;
      minIdx = idx;
    }
    if (s.val > maxSample.val) {
      maxSample = s;
      maxIdx = idx;
    }
  });

  const delta = Math.round((maxSample.val - minSample.val) * 10) / 10;
  if (delta < minSignificantDelta) return null;

  const cautionThreshold = threshold * 0.85;
  const sessionSamples = samples.filter((s) => s.hour >= startH);
  const lastSample = sessionSamples[sessionSamples.length - 1] || samples[samples.length - 1];
  const sessionPeak = sessionSamples.reduce((best, s) => (s.val > best.val ? s : best), sessionSamples[0] || maxSample);

  // Rising trend peaking during/into the session at dangerous or borderline levels
  if (maxIdx > minIdx && sessionPeak.val >= cautionThreshold && maxSample.hour >= startH) {
    const crossesLimit = minSample.val <= threshold && maxSample.val > threshold;
    const entersCaution = minSample.val < cautionThreshold && maxSample.val >= cautionThreshold;
    const worsensInDanger = minSample.val > threshold && maxSample.val > minSample.val;
    if (!crossesLimit && !entersCaution && !worsensInDanger) return null;

    const label = metric === 'WAVE' ? 'בגובה הגלים' : 'בעוצמת הרוח';
    const tail = crossesLimit
      ? `חוצה את הסף (${threshold} ${unitLabel}) ומסכן את הפעילות`
      : worsensInDanger
      ? 'תנאי הים מחמירים ומסכנים את הפעילות'
      : 'עולה לרמה גבולית לקראת ובזמן הפעילות';

    return {
      metric,
      direction: 'RISING',
      impact: 'ENDANGERS',
      message: `מגמת עלייה ${label} (${minSample.val}→${maxSample.val} ${unitLabel}) — ${tail}`,
    };
  }

  // Falling trend starting high before/at start and calming into safe/workable range
  if (minIdx > maxIdx && maxSample.val >= cautionThreshold && lastSample.val < maxSample.val) {
    const dropsBelowLimit = maxSample.val > threshold && lastSample.val <= threshold;
    const clearsCaution = maxSample.val >= cautionThreshold && lastSample.val < threshold * 0.8;
    if (!dropsBelowLimit && !clearsCaution) return null;

    const label = metric === 'WAVE' ? 'בגובה הגלים' : 'בעוצמת הרוח';
    const tail = dropsBelowLimit
      ? 'יורד מתחת לסף ומאפשר את קיום הפעילות'
      : 'התנאים נרגעים ומאפשרים פעילות בטוחה יותר';

    return {
      metric,
      direction: 'FALLING',
      impact: 'ENABLES',
      message: `מגמת ירידה ${label} (${maxSample.val}→${lastSample.val} ${unitLabel}) — ${tail}`,
    };
  }

  return null;
};

export const analyzeSeaConditionsTrends = (params: {
  dayPoints: HourlyMarinePoint[];
  startH: number;
  endH: number;
  config: ClubWeatherConfig;
}): SeaTrendNotice[] => {
  const { dayPoints, startH, endH, config } = params;
  const lookbackStart = Math.max(0, startH - 3);
  const lookaheadEnd = Math.min(23, endH + 1);
  const relevantPoints = dayPoints.filter((p) => {
    const h = Number(p.isoHour.slice(11, 13));
    return h >= lookbackStart && h <= lookaheadEnd;
  });

  if (relevantPoints.length < 2) return [];

  const waveSamples: SamplePoint[] = relevantPoints
    .filter((p) => p.waveHeightCm !== null)
    .map((p) => ({ hour: Number(p.isoHour.slice(11, 13)), val: p.waveHeightCm! }));

  const windSamples: SamplePoint[] = relevantPoints
    .map((p) => ({
      hour: Number(p.isoHour.slice(11, 13)),
      val: toWindUnitValue(p.windSpeedKmh, config.windUnit),
    }))
    .filter((s): s is SamplePoint => s.val !== null);

  const notices: SeaTrendNotice[] = [];
  const waveTrend = detectMetricTrend({
    samples: waveSamples,
    startH,
    threshold: config.maxWaveCm,
    minSignificantDelta: 12,
    metric: 'WAVE',
    unitLabel: 'ס"מ',
  });
  if (waveTrend) notices.push(waveTrend);

  const windTrend = detectMetricTrend({
    samples: windSamples,
    startH,
    threshold: config.maxWindSpeed,
    minSignificantDelta: config.windUnit === 'KN' ? 2.5 : 4.5,
    metric: 'WIND',
    unitLabel: formatWindUnitLabel(config.windUnit),
  });
  if (windTrend) notices.push(windTrend);

  return notices;
};
