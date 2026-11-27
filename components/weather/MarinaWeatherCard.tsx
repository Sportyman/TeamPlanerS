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
        className={`w-full space-y-2.5 ${isSplash ? 'max-w-md mx-auto' : ''}`}
        aria-label="טוען מדדי מרינה תל אביב"
      >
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
      <div
        className={`w-full rounded-2xl surface-3d px-4 py-3 flex items-center justify-between gap-3 text-xs ${
          isSplash ? 'max-w-md mx-auto' : ''
        }`}
      >
        <span className="font-bold text-slate-700">מרינה תל אביב · לא ניתן לטעון תחזית כרגע</span>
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
      className={`w-full space-y-2.5 ${isSplash ? 'max-w-md mx-auto' : ''}`}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="min-w-0 text-right">
          <h2 className="text-sm font-extrabold text-slate-900 truncate">{weather.stationName}</h2>
          <p className="text-xs font-semibold text-slate-500 tabular-nums truncate">
            {weather.weatherLabel} · עדכון {weather.observedHour}
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={isLoading}
          aria-label="רענן מזג אוויר"
          className="min-h-[44px] min-w-[44px] rounded-xl tile-3d text-slate-600 hover:text-brand-700 flex items-center justify-center shrink-0"
        >
          <RefreshCw size={16} className={isLoading ? 'animate-spin text-brand-600' : ''} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3 text-center tabular-nums">
        {/* Wind 3D Block */}
        <div
          className="rounded-2xl px-2.5 py-3 bg-gradient-to-b from-white via-[#F4F9FF] to-[#E3F0FC] border border-sky-200/90 border-b-[4px] border-b-[#94BEE5] shadow-[0_10px_20px_-10px_rgba(2,132,199,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] flex flex-col items-center justify-between"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-sky-400 to-brand-600 text-white shadow-[0_3px_0_#075985] flex items-center justify-center mb-1.5">
            <Wind size={16} />
          </div>
          <div className="text-[11px] font-bold text-slate-500">רוח</div>
          <div className="font-mono text-xl font-extrabold text-slate-900 leading-tight mt-0.5">
            {weather.windKnots !== null ? weather.windKnots : '—'}
            <span className="font-sans text-[11px] font-bold text-slate-500 mr-1">קשר</span>
          </div>
          <div className="text-[11px] font-semibold text-slate-600 flex items-center justify-center gap-1 mt-1 truncate max-w-full">
            <Compass size={11} className="text-brand-600 shrink-0" />
            <span className="truncate">{weather.windDirectionHe}</span>
          </div>
        </div>

        {/* Waves 3D Block */}
        <div
          className="rounded-2xl px-2.5 py-3 bg-gradient-to-b from-white via-[#F1FBFF] to-[#DFF3FA] border border-cyan-200/90 border-b-[4px] border-b-[#7CC5DF] shadow-[0_10px_20px_-10px_rgba(14,165,233,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] flex flex-col items-center justify-between"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-cyan-400 to-sky-600 text-white shadow-[0_3px_0_#0369A1] flex items-center justify-center mb-1.5">
            <Waves size={16} />
          </div>
          <div className="text-[11px] font-bold text-slate-500">גלים</div>
          <div className="font-mono text-xl font-extrabold text-slate-900 leading-tight mt-0.5">
            {weather.waveHeightCm !== null ? weather.waveHeightCm : '—'}
            <span className="font-sans text-[11px] font-bold text-slate-500 mr-1">ס״מ</span>
          </div>
          <div className="text-[11px] font-semibold text-slate-600 mt-1 truncate max-w-full">
            {weather.wavePeriodSec !== null ? `מחזור ${weather.wavePeriodSec} שנ׳` : 'מצב ים'}
          </div>
        </div>

        {/* Temperature 3D Block */}
        <div
          className="rounded-2xl px-2.5 py-3 bg-gradient-to-b from-white via-[#FFF9F2] to-[#FCEBDB] border border-orange-200/90 border-b-[4px] border-b-[#E7AE7B] shadow-[0_10px_20px_-10px_rgba(234,88,12,0.22),inset_0_1px_0_rgba(255,255,255,0.95)] flex flex-col items-center justify-between"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-amber-400 to-orange-500 text-white shadow-[0_3px_0_#C2410C] flex items-center justify-center mb-1.5">
            <Thermometer size={16} />
          </div>
          <div className="text-[11px] font-bold text-slate-500">טמפרטורה</div>
          <div className="font-mono text-xl font-extrabold text-slate-900 leading-tight mt-0.5">
            {weather.tempC !== null ? `${weather.tempC}°` : '—'}
          </div>
          <div className="text-[11px] font-semibold text-slate-600 mt-1 truncate max-w-full">
            {weather.gustKnots !== null ? `משבים ${weather.gustKnots} ק׳` : 'תנאי שטח'}
          </div>
        </div>
      </div>
    </section>
  );
};
