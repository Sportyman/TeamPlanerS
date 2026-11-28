import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, CheckCircle2, Compass, Info, MapPin, RefreshCw, Settings2, Thermometer, TrendingDown, TrendingUp, Waves, Wind,
} from 'lucide-react';
import { Club } from '../../types';
import { ClubWeatherConfig } from '../../types/weather';
import { useClubWeatherForecast } from '../../hooks/useClubWeatherForecast';
import { formatWindUnitLabel, getCompassDirectionHe, toWindUnitValue } from '../../services/weather/weatherDefaults';
import { SeaHourlyStrip } from './SeaHourlyStrip';

interface SeaForecastBannerProps {
  club?: Club | null;
  isAdmin?: boolean;
  dateOverride?: string;
  timeOverride?: string;
  configOverride?: ClubWeatherConfig;
  compact?: boolean;
  hideSettingsLink?: boolean;
}

const STATUS_STYLE = {
  SAFE: { wrap: 'border-emerald-200 border-b-[4px] border-b-emerald-300 bg-gradient-to-b from-white to-emerald-50/70', badge: 'bg-emerald-600 text-white', title: 'text-emerald-950', body: 'text-emerald-900', icon: CheckCircle2 },
  CAUTION: { wrap: 'border-amber-200 border-b-[4px] border-b-amber-300 bg-gradient-to-b from-white to-amber-50/80', badge: 'bg-amber-600 text-white', title: 'text-amber-950', body: 'text-amber-900', icon: AlertTriangle },
  EXCEEDED: { wrap: 'border-red-200 border-b-[4px] border-b-red-300 bg-gradient-to-b from-white to-red-50/85', badge: 'bg-red-600 text-white', title: 'text-red-950', body: 'text-red-900', icon: AlertTriangle },
  OUT_OF_RANGE: { wrap: 'border-slate-200 border-b-[4px] border-b-slate-300 bg-gradient-to-b from-white to-slate-50', badge: 'bg-slate-600 text-white', title: 'text-slate-900', body: 'text-slate-600', icon: Info },
  UNAVAILABLE: { wrap: 'border-slate-200 border-b-[4px] border-b-slate-300 bg-gradient-to-b from-white to-slate-50', badge: 'bg-slate-500 text-white', title: 'text-slate-900', body: 'text-slate-600', icon: Info },
} as const;

export const SeaForecastBanner: React.FC<SeaForecastBannerProps> = ({
  club, isAdmin = false, dateOverride, timeOverride, configOverride, compact = false, hideSettingsLink = false,
}) => {
  const { summary, isLoading, error, missingLocation, target, effectiveConfig, refresh } = useClubWeatherForecast({
    club, dateOverride, timeOverride, configOverride,
  });

  if (!club || !effectiveConfig?.enabled || !target) return null;

  if (missingLocation) {
    return (
      <div className="rounded-2xl surface-3d px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs print:hidden">
        <div className="flex items-center gap-2 text-slate-700 font-semibold">
          <MapPin size={15} className="text-brand-600 shrink-0" />
          <span>ניטור ים פעיל עבור "{target.locationName || club.label}", אך חסרות קואורדינטות GPS לתחזית.</span>
        </div>
        {isAdmin && (
          <Link to="/app/manage?view=SCHEDULE" className="min-h-[40px] px-3 py-2 rounded-xl tile-3d text-brand-700 font-bold flex items-center">
            בחר מיקום מדויק על המפה
          </Link>
        )}
      </div>
    );
  }

  if (isLoading && !summary) {
    return (
      <div className="rounded-2xl surface-3d px-4 py-3.5 animate-pulse flex items-center gap-3 print:hidden">
        <Waves size={18} className="text-sky-500 shrink-0" />
        <div className="text-xs font-bold text-slate-500">טוען תחזית ים ורוח ({target.displayDate} · {target.locationName})...</div>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="rounded-2xl border border-red-200 border-b-[4px] border-b-red-300 bg-red-50 px-4 py-3 flex items-center justify-between gap-3 text-xs print:hidden">
        <span className="font-bold text-red-800">{error}</span>
        <button type="button" onClick={refresh} className="min-h-[40px] px-3 rounded-xl bg-white border border-red-200 text-red-700 font-bold flex items-center gap-1.5">
          <RefreshCw size={13} /> נסה שוב
        </button>
      </div>
    );
  }

  if (!summary) return null;

  const st = STATUS_STYLE[summary.evaluation.status];
  const StatusIcon = st.icon;
  const unitLabel = formatWindUnitLabel(effectiveConfig.windUnit);
  const windVal = toWindUnitValue(summary.peakWindKmh, effectiveConfig.windUnit);
  const gustVal = toWindUnitValue(summary.peakGustsKmh, effectiveConfig.windUnit);
  const trends = summary.evaluation.trends || [];
  const waveTrend = trends.find((t) => t.metric === 'WAVE');
  const windTrend = trends.find((t) => t.metric === 'WIND');

  return (
    <section aria-label="תחזית ים, רוח וגלים" className={`rounded-3xl border p-4 space-y-3.5 shadow-[0_12px_28px_-14px_rgba(12,74,110,0.18)] print:hidden ${st.wrap}`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-sm ${st.badge}`}>
            <StatusIcon size={18} />
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`text-sm font-extrabold ${st.title}`}>{summary.evaluation.recommendationTitle}</h3>
              {summary.isOneOffLocation && (
                <span className="text-[11px] font-bold text-amber-800">· מיקום זמני</span>
              )}
            </div>
            <p className={`text-xs leading-relaxed font-medium ${st.body}`}>{summary.evaluation.recommendationBody}</p>
            {trends.length > 0 && (
              <div className="space-y-1 pt-1">
                {trends.map((t) => {
                  const Icon = t.direction === 'RISING' ? TrendingUp : TrendingDown;
                  const tone = t.impact === 'ENDANGERS' ? 'text-red-800 font-bold' : 'text-emerald-800 font-bold';
                  return (
                    <div key={`${t.metric}-${t.direction}`} className={`flex items-start gap-1.5 text-xs ${tone}`}>
                      <Icon size={14} className="shrink-0 mt-0.5" />
                      <span>{t.message}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600 font-semibold pt-0.5 tabular-nums">
              <span>{summary.displayDate} · {summary.endTime ? `${summary.startTime}–${summary.endTime}` : summary.startTime}</span>
              <span>· {summary.locationName}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
          {isAdmin && !hideSettingsLink && (
            <Link to="/app/manage?view=WEATHER" className="min-h-[44px] px-3 rounded-xl tile-3d text-slate-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap">
              <Settings2 size={14} />
              <span>הגדרות סף</span>
            </Link>
          )}
          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            aria-label="רענן תחזית ים"
            className="min-h-[44px] min-w-[44px] rounded-xl tile-3d text-slate-600 disabled:opacity-50 flex items-center justify-center"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin text-brand-600' : ''} />
          </button>
        </div>
      </div>

      {!summary.isForecastLimitedRange && (
        <>
          <div className={`grid gap-2.5 ${compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 md:grid-cols-4'}`}>
            <div className="rounded-2xl px-3 py-2.5 bg-gradient-to-b from-white via-[#F1FBFF] to-[#DFF3FA] border border-cyan-200/90 border-b-[4px] border-b-[#7CC5DF] shadow-[0_8px_16px_-10px_rgba(14,165,233,0.28)]">
              <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-500">
                <span className="flex items-center gap-1.5"><Waves size={14} className="text-sky-600" /> גובה גלים</span>
                {waveTrend && (waveTrend.direction === 'RISING' ? <TrendingUp size={13} className="text-red-600" /> : <TrendingDown size={13} className="text-emerald-600" />)}
              </div>
              <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                {summary.peakWaveCm !== null ? `${summary.peakWaveCm} ס״מ` : 'ים שקט'}
              </div>
              <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {waveTrend ? (waveTrend.impact === 'ENDANGERS' ? 'מגמת עלייה מסכנת' : 'מגמת ירידה מאפשרת') : `סף: ${effectiveConfig.maxWaveCm} ס״מ`}
              </div>
            </div>

            <div className="rounded-2xl px-3 py-2.5 bg-gradient-to-b from-white via-[#F4F9FF] to-[#E3F0FC] border border-sky-200/90 border-b-[4px] border-b-[#94BEE5] shadow-[0_8px_16px_-10px_rgba(2,132,199,0.26)]">
              <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-500">
                <span className="flex items-center gap-1.5"><Wind size={14} className="text-brand-600" /> רוח צפויה</span>
                {windTrend && (windTrend.direction === 'RISING' ? <TrendingUp size={13} className="text-red-600" /> : <TrendingDown size={13} className="text-emerald-600" />)}
              </div>
              <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">{windVal !== null ? `${windVal} ${unitLabel}` : '—'}</div>
              <div className="text-[11px] font-semibold text-slate-500 tabular-nums truncate">
                {windTrend ? (windTrend.impact === 'ENDANGERS' ? 'מתחזקת לסף מסכן' : 'נחלשת לרמה מאפשרת') : gustVal !== null ? `משבים ${gustVal} · סף ${effectiveConfig.maxWindSpeed}` : `סף: ${effectiveConfig.maxWindSpeed} ${unitLabel}`}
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
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500"><Thermometer size={14} className="text-orange-500" /> מזג אוויר</div>
              <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">{summary.avgTempC !== null ? `${summary.avgTempC}°` : '—'}</div>
              <div className="text-[11px] font-semibold text-slate-500 truncate tabular-nums">
                {summary.weatherLabel}{summary.maxPrecipProbPct ? ` · ${summary.maxPrecipProbPct}% גשם` : ''}
              </div>
            </div>
          </div>

          <SeaHourlyStrip hourlyWindow={summary.hourlyWindow} startTime={summary.startTime} endTime={summary.endTime} windUnit={effectiveConfig.windUnit} unitLabel={unitLabel} />
        </>
      )}
    </section>
  );
};
