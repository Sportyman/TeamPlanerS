import React from 'react';
import { Compass, Thermometer, TrendingDown, TrendingUp, Waves, Wind } from 'lucide-react';
import { ClubWeatherConfig, SeaTrendNotice, SessionWeatherSummary } from '../../types/weather';
import { getCompassDirectionHe } from '../../services/weather/weatherDefaults';
import { WeatherConditionIcon } from './WeatherConditionIcon';

interface SeaForecastMetricsGridProps {
  summary: SessionWeatherSummary;
  effectiveConfig: ClubWeatherConfig;
  windVal: number | null;
  gustVal: number | null;
  unitLabel: string;
  compact: boolean;
  waveTrend?: SeaTrendNotice;
  windTrend?: SeaTrendNotice;
  withinAllowedLimit: boolean;
  flatSeaMaxWaveCm?: number;
}

export const SeaForecastMetricsGrid: React.FC<SeaForecastMetricsGridProps> = ({
  summary,
  effectiveConfig,
  windVal,
  gustVal,
  unitLabel,
  compact,
  waveTrend,
  windTrend,
  withinAllowedLimit,
  flatSeaMaxWaveCm = 20,
}) => {
  const risingColor = withinAllowedLimit ? 'text-emerald-600' : 'text-red-600';
  const isFlatSea = summary.peakWaveCm !== null && summary.peakWaveCm <= flatSeaMaxWaveCm;

  return (
    <div className={`grid gap-2.5 ${compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 md:grid-cols-4'}`}>
      <div className="rounded-2xl px-3 py-2.5 bg-gradient-to-b from-white via-[#F1FBFF] to-[#DFF3FA] border border-cyan-200/90 border-b-[4px] border-b-[#7CC5DF] shadow-[0_8px_16px_-10px_rgba(14,165,233,0.28)]">
        <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-500">
          <span className="flex items-center gap-1.5"><Waves size={14} className="text-sky-600" /> גובה גלים</span>
          {waveTrend && (waveTrend.direction === 'RISING' ? <TrendingUp size={13} className={risingColor} /> : <TrendingDown size={13} className="text-emerald-600" />)}
        </div>
        <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
          {isFlatSea ? 'ים פלטה' : summary.peakWaveCm !== null ? `${summary.peakWaveCm} ס״מ` : 'ים שקט'}
        </div>
        <div className={`text-[11px] font-semibold tabular-nums ${waveTrend && withinAllowedLimit ? 'text-emerald-700' : 'text-slate-500'}`}>
          {waveTrend
            ? (waveTrend.impact === 'ENDANGERS' ? (withinAllowedLimit ? 'בעלייה (בטווח המותר)' : 'מגמת עלייה מסכנת') : 'מגמת ירידה מאפשרת')
            : isFlatSea
            ? `${summary.peakWaveCm} ס״מ · סף: ${effectiveConfig.maxWaveCm} ס״מ`
            : `סף: ${effectiveConfig.maxWaveCm} ס״מ`}
        </div>
      </div>

      <div className="rounded-2xl px-3 py-2.5 bg-gradient-to-b from-white via-[#F4F9FF] to-[#E3F0FC] border border-sky-200/90 border-b-[4px] border-b-[#94BEE5] shadow-[0_8px_16px_-10px_rgba(2,132,199,0.26)]">
        <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-500">
          <span className="flex items-center gap-1.5"><Wind size={14} className="text-brand-600" /> רוח צפויה</span>
          {windTrend && (windTrend.direction === 'RISING' ? <TrendingUp size={13} className={risingColor} /> : <TrendingDown size={13} className="text-emerald-600" />)}
        </div>
        <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">{windVal !== null ? `${windVal} ${unitLabel}` : '—'}</div>
        <div className={`text-[11px] font-semibold tabular-nums leading-tight ${windTrend && withinAllowedLimit ? 'text-emerald-700' : 'text-slate-500'}`}>
          {windTrend ? (windTrend.impact === 'ENDANGERS' ? (withinAllowedLimit ? 'מתחזקת (בטווח המותר)' : 'מתחזקת לסף מסכן') : 'נחלשת לרמה מאפשרת') : gustVal !== null ? `משבים ${gustVal} · סף ${effectiveConfig.maxWindSpeed}` : `סף: ${effectiveConfig.maxWindSpeed} ${unitLabel}`}
        </div>
      </div>

      <div className="rounded-2xl px-3 py-2.5 bg-gradient-to-b from-white via-[#F4FCF9] to-[#E3F7F0] border border-emerald-200/90 border-b-[4px] border-b-[#8AD2B9] shadow-[0_8px_16px_-10px_rgba(16,185,129,0.22)]">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500"><Compass size={14} className="text-emerald-600" /> כיוון ומחזור</div>
        <div className="text-sm font-extrabold text-slate-900 mt-1 truncate">{getCompassDirectionHe(summary.windDirectionDeg)}</div>
        <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
          {summary.wavePeriodSec !== null ? `מחזור: ${summary.wavePeriodSec} שנ׳` : `גל: ${getCompassDirectionHe(summary.waveDirectionDeg)}`}
        </div>
      </div>

      <div className="rounded-2xl px-3 py-2.5 bg-gradient-to-b from-white via-[#FFF9F2] to-[#FCEBDB] border border-orange-200/90 border-b-[4px] border-b-[#E7AE7B] shadow-[0_8px_16px_-10px_rgba(234,88,12,0.22)]">
        <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-500">
          <span className="flex items-center gap-1.5"><Thermometer size={14} className="text-orange-500" /> טמפרטורה</span>
          <WeatherConditionIcon code={summary.weatherCode ?? null} isDay={summary.isDay} dayPhase={summary.dayPhase} size={14} />
        </div>
        <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">{summary.avgTempC !== null ? `${summary.avgTempC}°` : '—'}</div>
        <div className="text-[11px] font-semibold text-slate-600 leading-tight tabular-nums">
          {summary.weatherLabel}
          {summary.maxPrecipProbPct !== null && summary.maxPrecipProbPct >= 15 ? ` · ${summary.maxPrecipProbPct}% גשם` : ''}
          {summary.maxPrecipMm !== null && summary.maxPrecipMm !== undefined && summary.maxPrecipMm >= 0.1 ? ` (${summary.maxPrecipMm} מ״מ)` : ''}
        </div>
      </div>
    </div>
  );
};
