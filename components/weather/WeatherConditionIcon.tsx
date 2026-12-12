import React from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
} from 'lucide-react';
import { DayPhase } from '../../types/weather';
import { getWeatherConditionInfo, WeatherConditionKind } from '../../services/weather/weatherConditionFormat';

interface WeatherConditionIconProps {
  code?: number | null;
  isDay?: boolean | null;
  dayPhase?: DayPhase | null;
  kind?: WeatherConditionKind;
  size?: number;
  className?: string;
}

export const WeatherConditionIcon: React.FC<WeatherConditionIconProps> = ({
  code,
  isDay = true,
  dayPhase,
  kind,
  size = 14,
  className = '',
}) => {
  const resolved = kind || getWeatherConditionInfo(code ?? null, isDay, dayPhase).kind;

  switch (resolved) {
    case 'SUN':
      return <Sun size={size} className={`text-amber-500 shrink-0 ${className}`} />;
    case 'DAWN_CLEAR':
      return <Sunrise size={size} className={`text-amber-500 shrink-0 ${className}`} />;
    case 'DUSK_CLEAR':
      return <Sunset size={size} className={`text-orange-500 shrink-0 ${className}`} />;
    case 'NIGHT_CLEAR':
      return <Moon size={size} className={`text-indigo-500 shrink-0 ${className}`} />;
    case 'PARTLY_CLOUDY':
      return <CloudSun size={size} className={`text-amber-500 shrink-0 ${className}`} />;
    case 'NIGHT_PARTLY_CLOUDY':
      return <CloudMoon size={size} className={`text-indigo-500 shrink-0 ${className}`} />;
    case 'CLOUDY':
      return <Cloud size={size} className={`text-slate-500 shrink-0 ${className}`} />;
    case 'FOG':
      return <CloudFog size={size} className={`text-slate-500 shrink-0 ${className}`} />;
    case 'DRIZZLE':
      return <CloudDrizzle size={size} className={`text-sky-600 shrink-0 ${className}`} />;
    case 'LIGHT_RAIN':
    case 'RAIN':
    case 'HEAVY_RAIN':
      return <CloudRain size={size} className={`text-blue-600 shrink-0 ${className}`} />;
    case 'STORM':
      return <CloudLightning size={size} className={`text-indigo-600 shrink-0 ${className}`} />;
    default:
      return <Thermometer size={size} className={`text-slate-500 shrink-0 ${className}`} />;
  }
};
