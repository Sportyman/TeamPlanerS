import { MetNoHourPoint } from './metNoService';

export interface OpenMeteoModelSpec {
  id: 'ecmwf_ifs025' | 'ukmo_seamless' | 'gfs_seamless' | 'icon_seamless';
  weight: number;
  highSkill: boolean;
}

export const FORECAST_MODELS: readonly OpenMeteoModelSpec[] = [
  { id: 'ecmwf_ifs025', weight: 1.5, highSkill: true },
  { id: 'ukmo_seamless', weight: 1.15, highSkill: true },
  { id: 'gfs_seamless', weight: 1.0, highSkill: false },
  { id: 'icon_seamless', weight: 0.7, highSkill: false },
];

export interface ModelSample {
  weight: number;
  highSkill: boolean;
  tempC: number | null;
  windKmh: number | null;
  gustsKmh: number | null;
  windDirDeg: number | null;
  cloudPct: number | null;
  precipMm: number | null;
  precipProbPct: number | null;
  weatherCode: number | null;
  isDay: boolean | null;
}

export interface FusedAtmosPoint {
  temperatureC: number | null;
  windSpeedKmh: number | null;
  windGustsKmh: number | null;
  windDirectionDeg: number | null;
  weatherCode: number | null;
  precipProbPct: number | null;
  precipMm: number | null;
  isRainingNow: boolean;
  rainModelsAgreeing: number;
  totalModelsChecked: number;
  isDay: boolean | null;
}

const numAt = (arr: any[] | undefined, idx: number): number | null =>
  Array.isArray(arr) && typeof arr[idx] === 'number' && Number.isFinite(arr[idx]) ? arr[idx] : null;

export const extractOpenMeteoSamples = (block: any, idx: number): ModelSample[] => {
  if (!block || idx < 0) return [];
  const samples: ModelSample[] = [];
  for (const m of FORECAST_MODELS) {
    const s = `_${m.id}`;
    const tempC = numAt(block[`temperature_2m${s}`], idx) ?? (m.id === 'ecmwf_ifs025' ? numAt(block.temperature_2m, idx) : null);
    const windKmh = numAt(block[`wind_speed_10m${s}`], idx) ?? (m.id === 'ecmwf_ifs025' ? numAt(block.wind_speed_10m, idx) : null);
    const gustsKmh = numAt(block[`wind_gusts_10m${s}`], idx) ?? (m.id === 'ecmwf_ifs025' ? numAt(block.wind_gusts_10m, idx) : null);
    const windDirDeg = numAt(block[`wind_direction_10m${s}`], idx) ?? (m.id === 'ecmwf_ifs025' ? numAt(block.wind_direction_10m, idx) : null);
    const cloudPct = numAt(block[`cloud_cover${s}`], idx) ?? (m.id === 'ecmwf_ifs025' ? numAt(block.cloud_cover, idx) : null);
    const pTotal = numAt(block[`precipitation${s}`], idx) ?? (m.id === 'ecmwf_ifs025' ? numAt(block.precipitation, idx) : null);
    const rain = numAt(block[`rain${s}`], idx);
    const showers = numAt(block[`showers${s}`], idx);
    const rainSum = rain !== null || showers !== null ? (rain ?? 0) + (showers ?? 0) : null;
    const precipMm = pTotal !== null || rainSum !== null ? Math.max(pTotal ?? 0, rainSum ?? 0) : null;
    const precipProbPct = numAt(block[`precipitation_probability${s}`], idx) ?? (m.id === 'ecmwf_ifs025' ? numAt(block.precipitation_probability, idx) : null);
    const weatherCode = numAt(block[`weather_code${s}`], idx) ?? (m.id === 'ecmwf_ifs025' ? numAt(block.weather_code, idx) : null);
    const rawDay = numAt(block[`is_day${s}`], idx) ?? (m.id === 'ecmwf_ifs025' ? numAt(block.is_day, idx) : null);
    const isDay = rawDay !== null ? rawDay === 1 : null;

    if ([tempC, windKmh, weatherCode, precipMm, precipProbPct].some((v) => v !== null)) {
      samples.push({ weight: m.weight, highSkill: m.highSkill, tempC, windKmh, gustsKmh, windDirDeg, cloudPct, precipMm, precipProbPct, weatherCode, isDay });
    }
  }
  return samples;
};

const weightedAvg = (items: Array<{ val: number | null; w: number }>, decimals = 1): number | null => {
  const valid = items.filter((i): i is { val: number; w: number } => i.val !== null && Number.isFinite(i.val));
  if (!valid.length) return null;
  const wSum = valid.reduce((a, b) => a + b.w, 0);
  if (wSum <= 0) return null;
  const avg = valid.reduce((a, b) => a + b.val * b.w, 0) / wSum;
  const factor = Math.pow(10, decimals);
  return Math.round(avg * factor) / factor;
};

const weightedCircularDeg = (items: Array<{ deg: number | null; w: number }>): number | null => {
  const valid = items.filter((i): i is { deg: number; w: number } => i.deg !== null && Number.isFinite(i.deg));
  if (!valid.length) return null;
  let sin = 0;
  let cos = 0;
  for (const i of valid) {
    const rad = (i.deg * Math.PI) / 180;
    sin += Math.sin(rad) * i.w;
    cos += Math.cos(rad) * i.w;
  }
  const deg = (Math.atan2(sin, cos) * 180) / Math.PI;
  return Math.round((deg + 360) % 360);
};

const precipToWmoCode = (mm: number, hadThunder: boolean, hadShowers: boolean): number => {
  if (hadThunder) return 95;
  if (mm >= 4.0) return hadShowers ? 82 : 65;
  if (mm >= 1.5) return hadShowers ? 81 : 63;
  if (mm >= 0.25) return hadShowers ? 80 : 61;
  if (mm >= 0.05) return 53;
  return 51;
};

export const fuseMultiModelSources = (params: {
  samples: ModelSample[];
  metNo?: MetNoHourPoint | null;
  liveCurrent?: Partial<ModelSample> | null;
}): FusedAtmosPoint => {
  const { samples, metNo, liveCurrent } = params;
  const allSources: Array<ModelSample & { isMet?: boolean }> = [...samples];

  if (metNo) {
    allSources.push({
      weight: 1.35, highSkill: true, isMet: true,
      tempC: metNo.temperatureC, windKmh: metNo.windSpeedKmh, gustsKmh: null,
      windDirDeg: metNo.windDirectionDeg, cloudPct: metNo.cloudCoverPct,
      precipMm: metNo.precipMm, precipProbPct: metNo.inferredPrecipProbPct,
      weatherCode: metNo.weatherCode, isDay: null,
    });
  }
  if (liveCurrent) {
    allSources.push({
      weight: 1.4, highSkill: true,
      tempC: liveCurrent.tempC ?? null, windKmh: liveCurrent.windKmh ?? null,
      gustsKmh: liveCurrent.gustsKmh ?? null, windDirDeg: liveCurrent.windDirDeg ?? null,
      cloudPct: liveCurrent.cloudPct ?? null, precipMm: liveCurrent.precipMm ?? null,
      precipProbPct: null, weatherCode: liveCurrent.weatherCode ?? null,
      isDay: liveCurrent.isDay ?? null,
    });
  }

  const temperatureC = weightedAvg(allSources.map((s) => ({ val: s.tempC, w: s.weight })), 1);
  const windSpeedKmh = weightedAvg(allSources.map((s) => ({ val: s.windKmh, w: s.weight })), 1);
  const gustsAvg = weightedAvg(allSources.map((s) => ({ val: s.gustsKmh, w: s.weight })), 1);
  const gustVals = allSources.map((s) => s.gustsKmh).filter((g): g is number => g !== null).sort((a, b) => b - a);
  const windGustsKmh = gustVals.length >= 2 && gustsAvg !== null
    ? Math.max(gustsAvg, Math.round(((gustsAvg + gustVals[1]) / 2) * 10) / 10)
    : gustsAvg;
  const windDirectionDeg = weightedCircularDeg(allSources.map((s) => ({ deg: s.windDirDeg, w: s.weight })));
  const isDay = allSources.find((s) => s.isDay !== null)?.isDay ?? null;

  const wetSources = allSources.filter((s) => (s.precipMm !== null && s.precipMm >= 0.01) || (s.weatherCode !== null && s.weatherCode >= 51));
  const highSkillWet = wetSources.some((s) => s.highSkill);
  const rainModelsAgreeing = wetSources.length;
  const totalModelsChecked = allSources.filter((s) => s.weatherCode !== null || s.precipMm !== null).length;

  const wetPrecipVals = wetSources.map((s) => s.precipMm).filter((v): v is number => v !== null && v > 0);
  const maxWetPrecip = wetPrecipVals.length ? Math.max(...wetPrecipVals) : 0;
  const avgWetPrecip = wetPrecipVals.length ? Math.round((wetPrecipVals.reduce((a, b) => a + b, 0) / wetPrecipVals.length) * 100) / 100 : null;
  const hasConsensusRain = highSkillWet || rainModelsAgreeing >= 2;

  const hadThunder = wetSources.some((s) => (s.weatherCode ?? 0) >= 95);
  const hadShowers = wetSources.some((s) => {
    const c = s.weatherCode ?? 0;
    return c >= 80 && c <= 82;
  });

  let weatherCode: number | null = null;
  if (hasConsensusRain) {
    const maxWetCode = Math.max(...wetSources.map((s) => s.weatherCode ?? 51));
    const derived = maxWetPrecip >= 0.01 ? precipToWmoCode(avgWetPrecip ?? maxWetPrecip, hadThunder, hadShowers) : maxWetCode;
    weatherCode = Math.max(51, Math.min(95, Math.max(derived, maxWetCode >= 61 ? 61 : 51)));
  } else {
    const skyCodes = allSources.filter((s) => s.weatherCode !== null);
    if (skyCodes.length > 0) {
      weatherCode = skyCodes[0].weatherCode;
      const cloudAvg = weightedAvg(allSources.map((s) => ({ val: s.cloudPct, w: s.weight })), 0);
      if (cloudAvg !== null && (weatherCode === null || weatherCode <= 3)) {
        weatherCode = cloudAvg >= 80 ? 3 : cloudAvg >= 40 ? 2 : cloudAvg >= 15 ? 1 : 0;
      }
    }
  }

  const probs = allSources.map((s) => ({ val: s.precipProbPct, w: s.weight, wet: (s.precipMm ?? 0) >= 0.01 || (s.weatherCode ?? 0) >= 51 || (s.precipProbPct ?? 0) >= 45 }));
  const validProbs = probs.filter((p): p is { val: number; w: number; wet: boolean } => p.val !== null);
  let precipProbPct = weightedAvg(validProbs, 0);

  if (hasConsensusRain) {
    const wetProbs = validProbs.filter((p) => p.wet || p.val >= 35);
    const wetMean = weightedAvg(wetProbs, 0) ?? 0;
    const wetMax = wetProbs.length ? Math.max(...wetProbs.map((p) => p.val)) : 0;
    const minActiveFloor = maxWetPrecip >= 0.25 ? 75 : 65;
    precipProbPct = Math.min(100, Math.round(Math.max(precipProbPct ?? 0, wetMean, Math.min(90, wetMax), minActiveFloor)));
  } else if (precipProbPct !== null) {
    precipProbPct = Math.round(precipProbPct);
  }

  const precipMm = hasConsensusRain ? (avgWetPrecip ?? maxWetPrecip) : (allSources.some((s) => s.precipMm !== null) ? 0 : null);
  const isRainingNow = hasConsensusRain && ((weatherCode ?? 0) >= 51 || (precipMm ?? 0) >= 0.01);

  return {
    temperatureC, windSpeedKmh, windGustsKmh, windDirectionDeg, weatherCode,
    precipProbPct, precipMm, isRainingNow, rainModelsAgreeing, totalModelsChecked, isDay,
  };
};
