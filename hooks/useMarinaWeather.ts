import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_PUBLIC_WEATHER_STATION,
  PUBLIC_WEATHER_STATION_LIST,
  PublicWeatherStationId,
} from '../config/rbacPresets';
import { fetchPublicWeatherSnapshot, MarinaWeatherSnapshot } from '../services/weather/marinaWeatherService';

export type StationSwitchDirection = 'up' | 'down' | null;

const getStationIndex = (id: PublicWeatherStationId): number =>
  Math.max(0, PUBLIC_WEATHER_STATION_LIST.findIndex((s) => s.id === id));

export const useMarinaWeather = (enabled = true) => {
  const [stationId, setStationIdState] = useState<PublicWeatherStationId>(DEFAULT_PUBLIC_WEATHER_STATION.id);
  const [switchDirection, setSwitchDirection] = useState<StationSwitchDirection>(null);
  const [weather, setWeather] = useState<MarinaWeatherSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const forceRefreshRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const forceRefresh = forceRefreshRef.current;
    forceRefreshRef.current = false;
    setIsLoading(true);
    setError(null);

    fetchPublicWeatherSnapshot(stationId, forceRefresh)
      .then((snap) => {
        if (!cancelled) setWeather(snap);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'לא ניתן לטעון כרגע נתוני מזג אוויר');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [stationId, refreshNonce, enabled]);

  const refresh = useCallback(() => {
    forceRefreshRef.current = true;
    setRefreshNonce((n) => n + 1);
  }, []);

  const setStationId = useCallback((nextId: PublicWeatherStationId) => {
    setStationIdState((prev) => {
      if (prev === nextId) return prev;
      setSwitchDirection(getStationIndex(nextId) > getStationIndex(prev) ? 'up' : 'down');
      return nextId;
    });
  }, []);

  const cycleStation = useCallback(() => {
    setStationIdState((prev) => {
      const currentIdx = getStationIndex(prev);
      const nextIdx = (currentIdx + 1) % PUBLIC_WEATHER_STATION_LIST.length;
      setSwitchDirection(nextIdx > currentIdx ? 'up' : 'down');
      return PUBLIC_WEATHER_STATION_LIST[nextIdx].id;
    });
  }, []);

  return { weather, isLoading, error, refresh, stationId, switchDirection, setStationId, cycleStation };
};
