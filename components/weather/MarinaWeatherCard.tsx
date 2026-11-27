import React from 'react';
import { Compass, RefreshCw, Thermometer, Waves, Wind } from 'lucide-react';
import { useMarinaWeather } from '../../hooks/useMarinaWeather';

interface MarinaWeatherCardProps {
  variant?: 'splash' | 'compact';
}

export const MarinaWeatherCard: React.FC<MarinaWeatherCardProps> = ({ variant = 'compact' }) => {
  const { weather, isLoading, error, refresh } = useMarinaWeather();
  const isSplash = variant === 'splash';

  if (isLoading && !weather) {
    return (
      <div
        className={`w-full rounded-3xl border border-sky-200/70 bg-white/80 backdrop-blur-md px-4 py-3.5 text-center text-xs font-semibold text-slate-500 ${
          isSplash ? 'max-w-sm mx-auto shadow-sm' : ''
        }`}
      >
        טוען מדדי ים ומזג אוויר · מרינה תל אביב...
      </div>
    );
  }

  if (error && !weather) {
    return (
      <div
        className={`w-full rounded-3xl border border-slate-200 bg-white/85 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3 text-xs ${
          isSplash ? 'max-w-sm mx-auto' : ''
        }`}
      >
        <span className="font-semibold text-slate-600">מרינה תל אביב · לא ניתן לטעון תחזית כרגע</span>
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

  return (
    <section
      aria-label="תחזית מרינה תל אביב"
      className={`w-full rounded-3xl border border-sky-200/80 bg-white/85 backdrop-blur-md shadow-[0_10px_30px_-14px_rgba(14,165,233,0.28)] ${
        isSplash ? 'max-w-md mx-auto px-4 py-3.5' : 'px-4 py-3'
      }`}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-sky-100 text-brand-700 flex items-center justify-center shrink-0">
            <Waves size={17} />
          </span>
          <div className="min-w-0 text-right">
            <div className="text-sm font-extrabold text-slate-900 truncate">{weather.stationName}</div>
            <div className="text-xs text-slate-500 font-medium tabular-nums truncate">
              {weather.weatherLabel} · עדכון {weather.observedHour}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={isLoading}
          aria-label="רענן מזג אוויר"
          className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-brand-700 hover:bg-sky-50 flex items-center justify-center transition-colors shrink-0"
        >
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2.5 text-center tabular-nums">
        <div className="py-1 px-1">
          <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500">
            <Wind size={13} className="text-brand-600" />
            <span>רוח</span>
          </div>
          <div className="font-mono text-base font-bold text-slate-900 mt-0.5">
            {weather.windKnots !== null ? `${weather.windKnots}` : '—'}
            <span className="font-sans text-[11px] font-semibold text-slate-500 mr-1">קשר</span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1 truncate">
            <Compass size={11} className="text-slate-400 shrink-0" />
            <span>{weather.windDirectionHe}</span>
          </div>
        </div>

        <div className="py-1 px-1 border-x border-slate-200/70">
          <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500">
            <Waves size={13} className="text-sky-600" />
            <span>גלים</span>
          </div>
          <div className="font-mono text-base font-bold text-slate-900 mt-0.5">
            {weather.waveHeightCm !== null ? `${weather.waveHeightCm}` : '—'}
            <span className="font-sans text-[11px] font-semibold text-slate-500 mr-1">ס״מ</span>
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {weather.wavePeriodSec !== null ? `מחזור ${weather.wavePeriodSec} שנ׳` : 'מצב ים'}
          </div>
        </div>

        <div className="py-1 px-1">
          <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500">
            <Thermometer size={13} className="text-orange-500" />
            <span>טמפ׳</span>
          </div>
          <div className="font-mono text-base font-bold text-slate-900 mt-0.5">
            {weather.tempC !== null ? `${weather.tempC}°` : '—'}
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {weather.gustKnots !== null ? `משבים ${weather.gustKnots} ק׳` : 'תנאי שטח'}
          </div>
        </div>
      </div>
    </section>
  );
};
