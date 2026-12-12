import { DEFAULT_PUBLIC_WEATHER_STATION } from '../../config/rbacPresets';
import { DayPhase, HourlyMarinePoint } from '../../types/weather';
import { fetchOpenMeteoMarineForecast, resolveDayPhase } from './openMeteoService';
import { getCompassDirectionHe, getWmoWeatherLabelHe, kmhToKnots } from './weatherDefaults';

export const FLAT_SEA_MAX_WAVE_CM = 20;

export interface MarinaWeatherSnapshot {
  stationName: string;
  observedHour: string;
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
  fetchedAtIso: string;
}

const getIsraelDateAndTime = (): { isoDate: string; hourStr: string; hourNum: number; minutesOfDay: number } => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  const hourRaw = Number(get('hour')) % 24;
  const minRaw = Number(get('minute')) % 60;
  return {
    isoDate: `${get('year')}-${get('month')}-${get('day')}`,
    hourStr: String(hourRaw).padStart(2, '0'),
    hourNum: hourRaw,
    minutesOfDay: hourRaw * 60 + minRaw,
  };
};

const formatDisplayDateFromIso = (isoDate: string): string => {
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0].slice(2)}`;
};

const pickCurrentPoint = (hourly: HourlyMarinePoint[]): HourlyMarinePoint | null => {
  if (hourly.length === 0) return null;
  const { isoDate, hourStr, hourNum } = getIsraelDateAndTime();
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
  return hourly[0];
};

export const fetchTelAvivMarinaWeather = async (
  forceRefresh = false
): Promise<MarinaWeatherSnapshot> => {
  const { name, lat, lng } = DEFAULT_PUBLIC_WEATHER_STATION;
  const forecast = await fetchOpenMeteoMarineForecast(lat, lng, forceRefresh);
  const pt = pickCurrentPoint(forecast.hourly);
  const { isoDate, minutesOfDay } = getIsraelDateAndTime();
  const waveHeightCm = pt?.waveHeightCm ?? null;
  const targetDate = pt?.isoHour ? pt.isoHour.slice(0, 10) : isoDate;
  const dayPhase = resolveDayPhase(minutesOfDay, forecast.sunByDate?.[targetDate], pt?.isDay ?? null)
    ?? pt?.dayPhase
    ?? null;

  return {
    stationName: name,
    observedHour: pt?.hourLabel || '--:--',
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
    fetchedAtIso: forecast.fetchedAtIso,
  };
};
