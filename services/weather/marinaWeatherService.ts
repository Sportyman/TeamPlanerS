import {
  DEFAULT_PUBLIC_WEATHER_STATION,
  PUBLIC_WEATHER_STATIONS,
  PublicWeatherStationId,
} from '../../config/rbacPresets';
import { DayPhase, HourlyMarinePoint } from '../../types/weather';
import { fetchOpenMeteoMarineForecast, getIsraelClockNow, resolveDayPhase } from './openMeteoService';
import { getCompassDirectionHe, getWmoWeatherLabelHe, kmhToKnots } from './weatherDefaults';

export const FLAT_SEA_MAX_WAVE_CM = 20;

export interface MarinaWeatherSnapshot {
  stationId: PublicWeatherStationId;
  stationName: string;
  observedHour: string;
  observedModelSlot: string;
  observedDate: string;
  tempC: number | null;
  windKnots: number | null;
  windKmh: number | null;
  gustKnots: number | null;
  windDirectionHe: string;
  waveHeightCm: number | null;
  isFlatSea: boolean | null;
  wavePeriodSec: number | null;
  weatherLabel: string;
  weatherCode: number | null;
  isDay: boolean | null;
  dayPhase: DayPhase | null;
  precipProbPct: number | null;
  precipMm: number | null;
  isRainingNow: boolean;
  sourceLabel: string;
  fetchedAtIso: string;
}

const ilTimeFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jerusalem',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const formatIsraelClock = (iso: string): string => {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '--:--';
  return ilTimeFmt.format(dt);
};

const formatDisplayDateFromIso = (isoDate: string): string => {
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0].slice(2)}`;
};

const pickCurrentPoint = (hourly: HourlyMarinePoint[]): HourlyMarinePoint | null => {
  if (hourly.length === 0) return null;
  const { isoDate, hourStr, minutesOfDay } = getIsraelClockNow();
  const hourNum = Number(hourStr);
  const exactPrefix = `${isoDate}T${hourStr}:00`;
  const exact = hourly.find((p) => p.isoHour === exactPrefix);
  if (exact) return exact;

  const sameDay = hourly.filter((p) => p.isoHour.startsWith(isoDate));
  if (sameDay.length > 0) {
    return sameDay.reduce((best, cur) => {
      const hCur = Number(cur.isoHour.slice(11, 13));
      const hBest = Number(best.isoHour.slice(11, 13));
      return Math.abs(hCur - hourNum) < Math.abs(hBest - hourNum) ? cur : best;
    });
  }
  void minutesOfDay;
  return hourly[0];
};

export const fetchPublicWeatherSnapshot = async (
  stationId: PublicWeatherStationId = 'tel-aviv-marina',
  forceRefresh = false
): Promise<MarinaWeatherSnapshot> => {
  const { id, name, lat, lng } = PUBLIC_WEATHER_STATIONS[stationId] || DEFAULT_PUBLIC_WEATHER_STATION;
  const forecast = await fetchOpenMeteoMarineForecast(lat, lng, forceRefresh);
  const pt = forecast.currentNowcast ?? pickCurrentPoint(forecast.hourly);
  const { isoDate, minutesOfDay } = getIsraelClockNow();
  const waveHeightCm = pt?.waveHeightCm ?? null;
  const targetDate = pt?.isoHour ? pt.isoHour.slice(0, 10) : isoDate;
  const dayPhase = resolveDayPhase(minutesOfDay, forecast.sunByDate?.[targetDate], pt?.isDay ?? null)
    ?? pt?.dayPhase
    ?? null;
  const liveClock = formatIsraelClock(forecast.fetchedAtIso);
  const precipMm = pt?.precipMm !== null && pt?.precipMm !== undefined
    ? Math.round(pt.precipMm * 10) / 10
    : null;
  const isRainingNow = Boolean(pt?.isRainingNow || (pt?.weatherCode ?? 0) >= 51);

  return {
    stationId: id,
    stationName: name,
    observedHour: liveClock !== '--:--' ? liveClock : (pt?.hourLabel || '--:--'),
    observedModelSlot: pt?.isoHour ? pt.isoHour.slice(11, 16) : liveClock,
    observedDate: formatDisplayDateFromIso(targetDate),
    tempC: pt?.temperatureC !== null && pt?.temperatureC !== undefined ? Math.round(pt.temperatureC) : null,
    windKnots: pt?.windSpeedKmh !== null && pt?.windSpeedKmh !== undefined ? kmhToKnots(pt.windSpeedKmh) : null,
    windKmh: pt?.windSpeedKmh !== null && pt?.windSpeedKmh !== undefined ? Math.round(pt.windSpeedKmh) : null,
    gustKnots: pt?.windGustsKmh !== null && pt?.windGustsKmh !== undefined ? kmhToKnots(pt.windGustsKmh) : null,
    windDirectionHe: getCompassDirectionHe(pt?.windDirectionDeg ?? null),
    waveHeightCm,
    isFlatSea: waveHeightCm !== null ? waveHeightCm <= FLAT_SEA_MAX_WAVE_CM : null,
    wavePeriodSec: pt?.wavePeriodSec !== null && pt?.wavePeriodSec !== undefined ? Math.round(pt.wavePeriodSec * 10) / 10 : null,
    weatherLabel: getWmoWeatherLabelHe(pt?.weatherCode ?? null, pt?.isDay, dayPhase),
    weatherCode: pt?.weatherCode ?? null,
    isDay: pt?.isDay ?? null,
    dayPhase,
    precipProbPct: pt?.precipProbPct ?? null,
    precipMm,
    isRainingNow,
    sourceLabel: forecast.hasMetNoCrossCheck ? 'ECMWF + MET + 3 מודלים' : 'ECMWF + 3 מודלים',
    fetchedAtIso: forecast.fetchedAtIso,
  };
};

export const fetchTelAvivMarinaWeather = (forceRefresh = false): Promise<MarinaWeatherSnapshot> =>
  fetchPublicWeatherSnapshot('tel-aviv-marina', forceRefresh);

