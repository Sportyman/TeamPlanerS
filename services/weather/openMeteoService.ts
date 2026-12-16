import { HourlyMarinePoint } from '../../types/weather';
import { buildCurrentNowcast, mergeHourlyStreams } from './forecastStreamBuilder';
import { fetchMetNoHourlyMap } from './metNoService';
import { FORECAST_MODELS } from './multiModelWeatherFusion';
import { buildSunMap, DailySunWindow, getIsraelClockNow, resolveDayPhase } from './sunClockUtils';

export { getIsraelClockNow, resolveDayPhase };
export type { DailySunWindow };

const CACHE_TTL_MS = 10 * 60 * 1000;
const SESSION_PREFIX = 'etgarim_wx_v4_';

export interface CachedForecastEntry {
  fetchedAtMs: number;
  fetchedAtIso: string;
  hourly: HourlyMarinePoint[];
  currentNowcast?: HourlyMarinePoint;
  sunByDate?: Record<string, DailySunWindow>;
  hasMetNoCrossCheck?: boolean;
}

const memoryCache = new Map<string, CachedForecastEntry>();
const inflightRequests = new Map<string, Promise<CachedForecastEntry>>();

const cacheKeyForCoords = (lat: number, lng: number): string =>
  `${lat.toFixed(2)},${lng.toFixed(2)}`;

const readSessionCache = (key: string): CachedForecastEntry | null => {
  try {
    const raw = sessionStorage.getItem(`${SESSION_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedForecastEntry;
    if (Date.now() - parsed.fetchedAtMs < CACHE_TTL_MS && Array.isArray(parsed.hourly)) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
};

const writeSessionCache = (key: string, entry: CachedForecastEntry): void => {
  try {
    sessionStorage.setItem(`${SESSION_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // ignore storage quota errors
  }
};

const fetchWithTimeout = async (url: string, forceRefresh: boolean, timeoutMs = 9000): Promise<Response> => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      cache: forceRefresh ? 'no-store' : 'default',
    });
  } finally {
    window.clearTimeout(timer);
  }
};

export const fetchOpenMeteoMarineForecast = async (
  lat: number,
  lng: number,
  forceRefresh = false
): Promise<CachedForecastEntry> => {
  const key = cacheKeyForCoords(lat, lng);
  if (!forceRefresh) {
    const mem = memoryCache.get(key);
    if (mem && Date.now() - mem.fetchedAtMs < CACHE_TTL_MS) return mem;
    const sess = readSessionCache(key);
    if (sess) {
      memoryCache.set(key, sess);
      return sess;
    }
  } else {
    memoryCache.delete(key);
    try { sessionStorage.removeItem(`${SESSION_PREFIX}${key}`); } catch { /* ignore */ }
  }
  if (!forceRefresh && inflightRequests.has(key)) return inflightRequests.get(key)!;

  const promise = (async () => {
    const modelsParam = FORECAST_MODELS.map((m) => m.id).join(',');
    const rtParam = forceRefresh ? `&_rt=${Date.now()}` : '';
    const atmosUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
      `&models=${modelsParam}` +
      `&current=temperature_2m,precipitation,rain,showers,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day` +
      `&minutely_15=temperature_2m,precipitation,rain,showers,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,is_day` +
      `&hourly=temperature_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,weather_code,precipitation_probability,precipitation,rain,showers,is_day` +
      `&daily=sunrise,sunset&wind_speed_unit=kmh&timezone=Asia%2FJerusalem&forecast_days=7${rtParam}`;
    const marineUrl =
      `https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
      `&current=wave_height,wave_direction,wave_period` +
      `&hourly=wave_height,wave_direction,wave_period&timezone=Asia%2FJerusalem&forecast_days=7${rtParam}`;

    const [atmosRes, marineRes, metNoMap] = await Promise.all([
      fetchWithTimeout(atmosUrl, forceRefresh),
      fetchWithTimeout(marineUrl, forceRefresh).catch(() => null),
      fetchMetNoHourlyMap(lat, lng, forceRefresh),
    ]);
    if (!atmosRes.ok) throw new Error(`Open-Meteo weather request failed (${atmosRes.status})`);

    const atmosJson = await atmosRes.json();
    const marineJson = marineRes && marineRes.ok ? await marineRes.json().catch(() => null) : null;
    const sunByDate = buildSunMap(atmosJson);
    const hourly = mergeHourlyStreams(atmosJson, marineJson, metNoMap, sunByDate);
    const currentNowcast = buildCurrentNowcast(atmosJson, marineJson, metNoMap, hourly, sunByDate);

    if (currentNowcast) {
      const { hourIso } = getIsraelClockNow();
      const idx = hourly.findIndex((p) => p.isoHour === hourIso);
      if (idx >= 0 && currentNowcast.isRainingNow && !hourly[idx].isRainingNow) {
        hourly[idx] = {
          ...hourly[idx],
          weatherCode: currentNowcast.weatherCode,
          precipProbPct: currentNowcast.precipProbPct ?? hourly[idx].precipProbPct,
          precipMm: currentNowcast.precipMm ?? hourly[idx].precipMm,
          isRainingNow: true,
        };
      }
    }

    const entry: CachedForecastEntry = {
      fetchedAtMs: Date.now(),
      fetchedAtIso: new Date().toISOString(),
      sunByDate,
      hourly,
      currentNowcast,
      hasMetNoCrossCheck: Boolean(metNoMap && metNoMap.size > 0),
    };
    memoryCache.set(key, entry);
    writeSessionCache(key, entry);
    return entry;
  })();

  inflightRequests.set(key, promise);
  try { return await promise; } finally { inflightRequests.delete(key); }
};
