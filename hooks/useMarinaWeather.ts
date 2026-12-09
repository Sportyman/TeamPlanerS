import { useCallback, useEffect, useState } from 'react';
import { fetchTelAvivMarinaWeather, MarinaWeatherSnapshot } from '../services/weather/marinaWeatherService';

export const useMarinaWeather = (enabled = true) => {
  const [weather, setWeather] = useState<MarinaWeatherSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetchTelAvivMarinaWeather(refreshNonce > 0)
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
  }, [refreshNonce, enabled]);

  const refresh = useCallback(() => setRefreshNonce((n) => n + 1), []);

  return { weather, isLoading, error, refresh };
};
