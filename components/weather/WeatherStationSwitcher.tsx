import React from 'react';
import { Check, MapPin } from 'lucide-react';
import {
  PUBLIC_WEATHER_STATION_LIST,
  PUBLIC_WEATHER_STATIONS,
  PublicWeatherStationId,
} from '../../config/rbacPresets';
import { useLongPressMenu } from '../../hooks/useLongPressMenu';
import { StationSwitchDirection } from '../../hooks/useMarinaWeather';
import { useWheelTransition } from '../../hooks/useWheelTransition';

interface WeatherStationSwitcherProps {
  stationId: PublicWeatherStationId;
  switchDirection?: StationSwitchDirection;
  onCycle: () => void;
  onSelectStation: (id: PublicWeatherStationId) => void;
}

export const WeatherStationSwitcher: React.FC<WeatherStationSwitcherProps> = ({
  stationId,
  switchDirection = null,
  onCycle,
  onSelectStation,
}) => {
  const activeStation = PUBLIC_WEATHER_STATIONS[stationId] || PUBLIC_WEATHER_STATION_LIST[0];
  const { isOpen, closeMenu, containerRef, triggerProps } = useLongPressMenu({
    onShortPress: onCycle,
  });
  const { previousValue, rollDirection, transitionKey } = useWheelTransition(
    activeStation.id,
    switchDirection
  );
  const previousStation = previousValue ? PUBLIC_WEATHER_STATIONS[previousValue] : null;

  const inClass =
    rollDirection === 'up'
      ? 'animate-wheel-in-up'
      : rollDirection === 'down'
      ? 'animate-wheel-in-down'
      : '';
  const outClass =
    rollDirection === 'up'
      ? 'animate-wheel-out-up'
      : rollDirection === 'down'
      ? 'animate-wheel-out-down'
      : '';

  return (
    <div ref={containerRef} className="relative max-w-full text-right">
      <h2 className="text-sm font-extrabold text-slate-900">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-label={`${activeStation.name} — לחיצה להחלפת מיקום, לחיצה ארוכה לתפריט מיקומים`}
          data-tooltip="לחיצה להחלפת מיקום · לחיצה ארוכה לתפריט"
          className="inline-flex items-center gap-1.5 max-w-full rounded-lg py-0.5 pl-1.5 pr-0.5 text-right hover:bg-sky-50/90 hover:text-brand-700 active:scale-[0.98] transition-colors cursor-pointer select-none focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-500"
          {...triggerProps}
        >
          <MapPin size={13} className="text-brand-600 shrink-0" />
          <span className="relative inline-grid justify-items-start text-right overflow-hidden py-0.5 align-middle leading-snug [perspective:240px]">
            {previousStation && rollDirection && (
              <span
                key={`out-${transitionKey}`}
                aria-hidden="true"
                className={`whitespace-nowrap col-start-1 row-start-1 justify-self-start origin-right pointer-events-none ${outClass}`}
              >
                {previousStation.name}
              </span>
            )}
            <span
              key={`in-${transitionKey}`}
              className={`whitespace-nowrap col-start-1 row-start-1 justify-self-start origin-right ${inClass}`}
            >
              {activeStation.name}
            </span>
          </span>
        </button>
      </h2>

      {isOpen && (
        <div
          role="menu"
          aria-label="בחירת מיקום תחזית"
          className="absolute right-0 top-full mt-1 z-40 min-w-[178px] rounded-2xl bg-white/95 backdrop-blur-md border border-sky-100 shadow-lg p-1.5 space-y-1"
        >
          {PUBLIC_WEATHER_STATION_LIST.map((station) => {
            const isSelected = station.id === activeStation.id;
            return (
              <button
                key={station.id}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  onSelectStation(station.id);
                  closeMenu();
                }}
                className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                  isSelected ? 'bg-sky-50 text-brand-700' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{station.name}</span>
                {isSelected && <Check size={14} className="text-brand-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
