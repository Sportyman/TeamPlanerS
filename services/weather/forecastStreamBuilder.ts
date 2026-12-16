import { HourlyMarinePoint } from '../../types/weather';
import { MetNoHourPoint } from './metNoService';
import { extractOpenMeteoSamples, fuseMultiModelSources } from './multiModelWeatherFusion';
import { DailySunWindow, getIsraelClockNow, resolveDayPhase } from './sunClockUtils';

const numOrNull = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

export const mergeHourlyStreams = (
  atmosJson: any,
  marineJson: any,
  metNoMap: Map<string, MetNoHourPoint> | null,
  sunByDate: Record<string, DailySunWindow>
): HourlyMarinePoint[] => {
  const times: string[] = atmosJson?.hourly?.time || marineJson?.hourly?.time || [];
  const marineIdxMap = new Map<string, number>();
  (marineJson?.hourly?.time || []).forEach((t: string, idx: number) => marineIdxMap.set(t, idx));
  const aHourly = atmosJson?.hourly || {};
  const mHourly = marineJson?.hourly || {};

  return times.map((isoHour, i) => {
    const mIdx = marineIdxMap.get(isoHour);
    const waveHeightM = mIdx !== undefined ? numOrNull(mHourly.wave_height?.[mIdx]) : null;
    const waveHeightCm = waveHeightM !== null ? Math.round(waveHeightM * 100) : null;
    const samples = extractOpenMeteoSamples(aHourly, i);
    const fused = fuseMultiModelSources({
      samples,
      metNo: metNoMap?.get(isoHour) ?? null,
    });
    const hourNum = Number(isoHour.slice(11, 13));
    const dayPhase = resolveDayPhase(
      (Number.isFinite(hourNum) ? hourNum : 12) * 60 + 15,
      sunByDate[isoHour.slice(0, 10)],
      fused.isDay
    );

    return {
      isoHour,
      hourLabel: isoHour.slice(11, 16) || isoHour,
      waveHeightM,
      waveHeightCm,
      waveDirectionDeg: mIdx !== undefined ? numOrNull(mHourly.wave_direction?.[mIdx]) : null,
      wavePeriodSec: mIdx !== undefined ? numOrNull(mHourly.wave_period?.[mIdx]) : null,
      windSpeedKmh: fused.windSpeedKmh,
      windGustsKmh: fused.windGustsKmh,
      windDirectionDeg: fused.windDirectionDeg,
      temperatureC: fused.temperatureC,
      weatherCode: fused.weatherCode,
      precipProbPct: fused.precipProbPct,
      precipMm: fused.precipMm,
      isRainingNow: fused.isRainingNow,
      rainModelsAgreeing: fused.rainModelsAgreeing,
      totalModelsChecked: fused.totalModelsChecked,
      isDay: fused.isDay,
      dayPhase,
    };
  });
};

export const buildCurrentNowcast = (
  atmosJson: any,
  marineJson: any,
  metNoMap: Map<string, MetNoHourPoint> | null,
  hourly: HourlyMarinePoint[],
  sunByDate: Record<string, DailySunWindow>
): HourlyMarinePoint | undefined => {
  const { isoDate, slot15Iso, hourIso, minutesOfDay } = getIsraelClockNow();
  const baseHour = hourly.find((p) => p.isoHour === hourIso) || hourly[0];
  if (!baseHour && !atmosJson?.current) return undefined;

  const m15 = atmosJson?.minutely_15;
  const m15Times: string[] = m15?.time || [];
  let m15Idx = m15Times.indexOf(slot15Iso);
  if (m15Idx < 0 && m15Times.length > 0) {
    m15Idx = m15Times.findIndex((t) => t >= slot15Iso);
    if (m15Idx < 0) m15Idx = m15Times.length - 1;
  }

  const cur = atmosJson?.current;
  const curRainTotal = cur
    ? Math.max(numOrNull(cur.precipitation) ?? 0, (numOrNull(cur.rain) ?? 0) + (numOrNull(cur.showers) ?? 0))
    : null;
  const liveCurrent = cur
    ? {
        tempC: numOrNull(cur.temperature_2m),
        windKmh: numOrNull(cur.wind_speed_10m),
        gustsKmh: numOrNull(cur.wind_gusts_10m),
        windDirDeg: numOrNull(cur.wind_direction_10m),
        cloudPct: numOrNull(cur.cloud_cover),
        precipMm: curRainTotal,
        weatherCode: numOrNull(cur.weather_code),
        isDay: typeof cur.is_day === 'number' ? cur.is_day === 1 : null,
      }
    : null;

  const m15Samples = m15Idx >= 0 ? extractOpenMeteoSamples(m15, m15Idx) : [];
  const aIdx = (atmosJson?.hourly?.time || []).indexOf(hourIso);
  const hourSamples = aIdx >= 0 ? extractOpenMeteoSamples(atmosJson.hourly, aIdx) : [];
  const combinedSamples =
    m15Samples.length > 0
      ? m15Samples.map((ms, idx) => {
          const hs = hourSamples[idx];
          return {
            ...ms,
            precipProbPct: ms.precipProbPct ?? hs?.precipProbPct ?? null,
            precipMm: ms.precipMm !== null && hs?.precipMm !== null ? Math.max(ms.precipMm, hs.precipMm) : (ms.precipMm ?? hs?.precipMm ?? null),
            weatherCode: (ms.weatherCode ?? 0) >= 51 ? ms.weatherCode : ((hs?.weatherCode ?? 0) >= 51 && (ms.precipMm ?? 0) > 0 ? hs?.weatherCode : ms.weatherCode),
          };
        })
      : hourSamples;

  const fused = fuseMultiModelSources({
    samples: combinedSamples,
    metNo: metNoMap?.get(hourIso) ?? null,
    liveCurrent,
  });

  const mCur = marineJson?.current;
  const waveHeightM = numOrNull(mCur?.wave_height) ?? baseHour?.waveHeightM ?? null;
  const waveHeightCm = waveHeightM !== null ? Math.round(waveHeightM * 100) : (baseHour?.waveHeightCm ?? null);

  return {
    isoHour: slot15Iso,
    hourLabel: baseHour?.hourLabel || slot15Iso.slice(11, 16),
    waveHeightM,
    waveHeightCm,
    waveDirectionDeg: numOrNull(mCur?.wave_direction) ?? baseHour?.waveDirectionDeg ?? null,
    wavePeriodSec: numOrNull(mCur?.wave_period) ?? baseHour?.wavePeriodSec ?? null,
    windSpeedKmh: fused.windSpeedKmh ?? baseHour?.windSpeedKmh ?? null,
    windGustsKmh: fused.windGustsKmh ?? baseHour?.windGustsKmh ?? null,
    windDirectionDeg: fused.windDirectionDeg ?? baseHour?.windDirectionDeg ?? null,
    temperatureC: fused.temperatureC ?? baseHour?.temperatureC ?? null,
    weatherCode: fused.weatherCode ?? baseHour?.weatherCode ?? null,
    precipProbPct: fused.precipProbPct ?? baseHour?.precipProbPct ?? null,
    precipMm: fused.precipMm ?? baseHour?.precipMm ?? null,
    isRainingNow: fused.isRainingNow,
    rainModelsAgreeing: fused.rainModelsAgreeing,
    totalModelsChecked: fused.totalModelsChecked,
    isDay: fused.isDay ?? baseHour?.isDay ?? null,
    dayPhase: resolveDayPhase(minutesOfDay, sunByDate[isoDate], fused.isDay ?? baseHour?.isDay ?? null),
  };
};
