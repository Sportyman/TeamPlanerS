import React, { useMemo } from 'react';
import { Club } from '../../types';
import { AtlasWeatherType } from '../../config/tempScreenAtlasCatalog';
import { MarinaWeatherCard } from '../weather/MarinaWeatherCard';
import { SeaForecastBanner } from '../weather/SeaForecastBanner';
import { getDefaultWeatherConfig } from '../../services/weather/weatherDefaults';
import { MarinaWeatherSnapshot } from '../../services/weather/marinaWeatherService';

interface SharedMarinaWeatherState {
  weather: MarinaWeatherSnapshot | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

interface ScreenWeatherSlotProps {
  weatherType: AtlasWeatherType;
  previewClub: Club | null;
  forcePreviewWeather: boolean;
  marinaState: SharedMarinaWeatherState;
}

const getTomorrowIsoDate = (): string => {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const ScreenWeatherSlot: React.FC<ScreenWeatherSlotProps> = ({
  weatherType,
  previewClub,
  forcePreviewWeather,
  marinaState,
}) => {
  const tomorrowDate = useMemo(() => getTomorrowIsoDate(), []);

  if (weatherType === 'NONE') return null;
  if (weatherType === 'MARINA_SPLASH') {
    return <MarinaWeatherCard variant="splash" hideHeaderRefresh weatherState={marinaState} />;
  }
  if (weatherType === 'MARINA_COMPACT') {
    return <MarinaWeatherCard variant="compact" hideHeaderRefresh weatherState={marinaState} />;
  }

  const fallbackClub: Club = useMemo(() => {
    const defaultFallbackSchedule = {
      dayOfWeek: 5,
      startTime: '08:30',
      endTime: '11:30',
      locationName: 'מרינה תל אביב',
      lat: 32.0879,
      lng: 34.7695,
    };
    if (previewClub) {
      return {
        ...previewClub,
        defaultSchedule: previewClub.defaultSchedule?.lat !== undefined
          ? previewClub.defaultSchedule
          : {
              ...defaultFallbackSchedule,
              ...(previewClub.defaultSchedule || {}),
              lat: previewClub.defaultSchedule?.lat ?? 32.0879,
              lng: previewClub.defaultSchedule?.lng ?? 34.7695,
            },
      };
    }
    return {
      id: 'preview_club',
      label: 'מועדון לדוגמה',
      defaultSchedule: defaultFallbackSchedule,
    };
  }, [previewClub]);

  const baseCfg = fallbackClub.weatherConfig || getDefaultWeatherConfig(fallbackClub.id, fallbackClub.label);
  const configOverride = forcePreviewWeather ? { ...baseCfg, enabled: true } : baseCfg;

  if (!configOverride.enabled) {
    return <MarinaWeatherCard variant="compact" hideHeaderRefresh weatherState={marinaState} />;
  }

  return (
    <SeaForecastBanner
      club={fallbackClub}
      configOverride={configOverride}
      dateOverride={tomorrowDate}
      timeOverride={fallbackClub.defaultSchedule?.startTime || '08:30'}
      isAdmin
      compact={weatherType === 'SEA_FORECAST_COMPACT'}
      hideSettingsLink
    />
  );
};
