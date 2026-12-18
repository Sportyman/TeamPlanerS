import React from 'react';
import { Compass, RefreshCw, Thermometer, Waves, Wind } from 'lucide-react';
import { PUBLIC_WEATHER_STATIONS, PublicWeatherStationId } from '../../config/rbacPresets';
import { StationSwitchDirection, useMarinaWeather } from '../../hooks/useMarinaWeather';
import { MarinaWeatherSnapshot } from '../../services/weather/marinaWeatherService';
import { WeatherConditionIcon } from './WeatherConditionIcon';
import { WeatherStationSwitcher } from './WeatherStationSwitcher';
import {
  getTempMetricTheme,
  getWaveMetricTheme,
  getWindMetricTheme,
} from '../../services/weather/weatherMetricTheme';

interface MarinaWeatherState {
  weather: MarinaWeatherSnapshot | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
  stationId?: PublicWeatherStationId;
  switchDirection?: StationSwitchDirection;
  setStationId?: (id: PublicWeatherStationId) => void;
  cycleStation?: () => void;
}

interface MarinaWeatherCardProps {
  variant?: 'splash' | 'compact';
  hideHeaderRefresh?: boolean;
  weatherState?: MarinaWeatherState;
}

export const MarinaWeatherCard: React.FC<MarinaWeatherCardProps> = ({
  variant = 'compact',
  hideHeaderRefresh = false,
  weatherState,
}) => {
  const internalState = useMarinaWeather(!weatherState);
  const {
    weather,
    isLoading,
    error,
    refresh,
    stationId = 'tel-aviv-marina',
    switchDirection = null,
    setStationId,
    cycleStation,
  } = weatherState || internalState;
  const isSplash = variant === 'splash';
  const activeStationName = PUBLIC_WEATHER_STATIONS[stationId]?.name || weather?.stationName || 'מרינה תל אביב';

  if (isLoading && !weather) {
    return (
      <div className={`w-full space-y-2.5 ${isSplash ? 'max-w-md mx-auto' : ''}`} aria-label={`טוען מדדי ${activeStationName}`}>
        <div className="h-5 w-44 rounded-lg bg-sky-100/80 animate-pulse mx-auto" />
        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 rounded-2xl tile-3d animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !weather) {
    return (
      <div className={`w-full rounded-2xl surface-3d px-4 py-3 flex items-center justify-between gap-3 text-xs ${isSplash ? 'max-w-md mx-auto' : ''}`}>
        <span className="font-bold text-slate-700">{activeStationName} · לא ניתן לטעון תחזית כרגע</span>
        <button
          type="button"
          onClick={refresh}
          className="min-h-[44px] px-3 rounded-xl bg-sky-50 text-brand-700 font-bold flex items-center gap-1.5 whitespace-nowrap"
        >
          <RefreshCw size={14} />
          <span>נסה שוב</span>
        </button>
      </div>
    );
  }

  if (!weather) return null;

  const windTheme = getWindMetricTheme(weather.windKnots);
  const waveTheme = getWaveMetricTheme(weather.waveHeightCm);
  const tempTheme = getTempMetricTheme(weather.tempC);

  return (
    <section aria-label={`תחזית ${activeStationName}`} className={`w-full space-y-2.5 ${isSplash ? 'max-w-md mx-auto' : ''}`}>
      <div className="flex items-start justify-between gap-2 px-1">
        <div className="min-w-0 flex-1 text-right">
          {setStationId && cycleStation ? (
            <WeatherStationSwitcher stationId={stationId} switchDirection={switchDirection} onCycle={cycleStation} onSelectStation={setStationId} />
          ) : (
            <h2 className="text-sm font-extrabold text-slate-900 truncate">{activeStationName}</h2>
          )}
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500 tabular-nums">
            <span className="truncate">
              {weather.weatherLabel} · עדכון {weather.observedHour}
            </span>
            {weather.observedDate && <span className="shrink-0">{weather.observedDate}</span>}
          </div>
        </div>
        {!hideHeaderRefresh && (
          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            title={`רענן תחזית (${weather.sourceLabel})`}
            aria-label="רענן מזג אוויר"
            className="min-h-[44px] min-w-[44px] rounded-xl tile-3d text-slate-600 hover:text-brand-700 flex items-center justify-center shrink-0"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin text-brand-600' : ''} />
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3 text-center tabular-nums">
        {/* Wind 3D Block */}
        <div className={`rounded-2xl px-2 py-3 border border-b-[4px] flex flex-col items-center justify-between ${windTheme.cardClass}`}>
          <div className={`w-8 h-8 rounded-xl bg-gradient-to-b ${windTheme.iconBgClass} text-white ${windTheme.iconShadowClass} flex items-center justify-center mb-1.5`}>
            <Wind size={16} />
          </div>
          <div className="text-[11px] font-bold text-slate-500">רוח</div>
          <div className="font-mono text-xl font-extrabold text-slate-900 leading-tight mt-0.5">
            {weather.windKnots !== null ? weather.windKnots : '—'}
            <span className="font-sans text-[11px] font-bold text-slate-500 mr-1">קשר</span>
          </div>
          <div className="mt-1 flex flex-col items-center max-w-full leading-tight">
            <div className="text-[11px] font-semibold text-slate-700 flex items-center justify-center gap-1 max-w-full">
              <Compass size={11} className={`${windTheme.accentTextClass} shrink-0`} />
              <span>{weather.windDirectionHe}</span>
            </div>
            {weather.gustKnots !== null && (
              <span className="text-[10px] font-medium text-slate-500 whitespace-nowrap">משבים {weather.gustKnots} ק׳</span>
            )}
          </div>
        </div>

        {/* Waves 3D Block */}
        <div className={`rounded-2xl px-2 py-3 border border-b-[4px] flex flex-col items-center justify-between ${waveTheme.cardClass}`}>
          <div className={`w-8 h-8 rounded-xl bg-gradient-to-b ${waveTheme.iconBgClass} text-white ${waveTheme.iconShadowClass} flex items-center justify-center mb-1.5`}>
            <Waves size={16} />
          </div>
          <div className="text-[11px] font-bold text-slate-500">גלים</div>
          <div className="font-mono text-xl font-extrabold text-slate-900 leading-tight mt-0.5">
            {weather.waveHeightCm !== null ? weather.waveHeightCm : '—'}
            <span className="font-sans text-[11px] font-bold text-slate-500 mr-1">ס״מ</span>
          </div>
          <div className="mt-1 flex flex-col items-center max-w-full leading-tight">
            {weather.isFlatSea === true && (
              <span className="text-[11px] font-extrabold leading-tight text-emerald-700">ים פלטה</span>
            )}
            <span className="text-[10px] font-medium text-slate-500">
              {weather.wavePeriodSec !== null ? `מחזור ${weather.wavePeriodSec} שנ׳` : 'מצב ים'}
            </span>
          </div>
        </div>

        {/* Temperature 3D Block */}
        <div className={`rounded-2xl px-2 py-3 border border-b-[4px] flex flex-col items-center justify-between ${tempTheme.cardClass}`}>
          <div className={`w-8 h-8 rounded-xl bg-gradient-to-b ${tempTheme.iconBgClass} text-white ${tempTheme.iconShadowClass} flex items-center justify-center mb-1.5`}>
            <Thermometer size={16} />
          </div>
          <div className="text-[11px] font-bold text-slate-500">טמפרטורה</div>
          <div className="font-mono text-xl font-extrabold text-slate-900 leading-tight mt-0.5">
            {weather.tempC !== null ? `${weather.tempC}°` : '—'}
          </div>
          <div className="mt-1 flex flex-col items-center max-w-full leading-tight">
            <div className="text-[11px] font-bold text-slate-700 flex items-center justify-center gap-1 max-w-full">
              <WeatherConditionIcon code={weather.weatherCode} isDay={weather.isDay} dayPhase={weather.dayPhase} size={13} />
              <span>{weather.weatherLabel}</span>
            </div>
            {(weather.isRainingNow || (weather.precipProbPct !== null && weather.precipProbPct >= 15)) && (
              <span className={`text-[10px] text-sky-700 ${weather.isRainingNow ? 'font-bold' : 'font-semibold'}`}>
                {weather.isRainingNow
                  ? weather.precipMm !== null && weather.precipMm >= 0.1
                    ? `${weather.precipMm} מ״מ${weather.precipProbPct !== null ? ` · ${weather.precipProbPct}%` : ''}`
                    : `משקעים כעת${weather.precipProbPct !== null ? ` · ${weather.precipProbPct}%` : ''}`
                  : `${weather.precipProbPct}% סיכוי לגשם`}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
