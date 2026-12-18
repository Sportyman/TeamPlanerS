import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, CloudRain, Info, MapPin, RefreshCw, TrendingDown, TrendingUp, Waves,
} from 'lucide-react';
import { Club } from '../../types';
import { ClubWeatherConfig } from '../../types/weather';
import { useClubWeatherForecast } from '../../hooks/useClubWeatherForecast';
import { formatWindUnitLabel, toWindUnitValue } from '../../services/weather/weatherDefaults';
import { SeaHourlyStrip } from './SeaHourlyStrip';
import { SeaForecastMetricsGrid } from './SeaForecastMetricsGrid';

interface SeaForecastBannerProps {
  club?: Club | null;
  isAdmin?: boolean;
  dateOverride?: string;
  timeOverride?: string;
  configOverride?: ClubWeatherConfig;
  compact?: boolean;
  hideSettingsLink?: boolean;
}

const MINIMIZED_STORAGE_KEY = 'etgarim_sea_forecast_minimized';
const readInitialMinimized = (): boolean => {
  try { return localStorage.getItem(MINIMIZED_STORAGE_KEY) === '1'; } catch { return false; }
};

const STATUS_STYLE = {
  SAFE: { wrap: 'border-emerald-200 border-b-[4px] border-b-emerald-300 bg-gradient-to-b from-white to-emerald-50/70', badge: 'bg-emerald-600 text-white', title: 'text-emerald-950', body: 'text-emerald-900', icon: CheckCircle2 },
  CAUTION: { wrap: 'border-amber-200 border-b-[4px] border-b-amber-300 bg-gradient-to-b from-white to-amber-50/80', badge: 'bg-amber-600 text-white', title: 'text-amber-950', body: 'text-amber-900', icon: AlertTriangle },
  EXCEEDED: { wrap: 'border-red-200 border-b-[4px] border-b-red-300 bg-gradient-to-b from-white to-red-50/85', badge: 'bg-red-600 text-white', title: 'text-red-950', body: 'text-red-900', icon: AlertTriangle },
  OUT_OF_RANGE: { wrap: 'border-slate-200 border-b-[4px] border-b-slate-300 bg-gradient-to-b from-white to-slate-50', badge: 'bg-slate-600 text-white', title: 'text-slate-900', body: 'text-slate-600', icon: Info },
  UNAVAILABLE: { wrap: 'border-slate-200 border-b-[4px] border-b-slate-300 bg-gradient-to-b from-white to-slate-50', badge: 'bg-slate-500 text-white', title: 'text-slate-900', body: 'text-slate-600', icon: Info },
} as const;

export const SeaForecastBanner: React.FC<SeaForecastBannerProps> = ({
  club, isAdmin = false, dateOverride, timeOverride, configOverride, compact = false,
}) => {
  const [minimized, setMinimized] = useState<boolean>(readInitialMinimized);
  const { summary, isLoading, error, missingLocation, target, effectiveConfig, activityProfile, refresh } = useClubWeatherForecast({
    club, dateOverride, timeOverride, configOverride,
  });

  const toggleMinimized = () => {
    setMinimized((prev) => {
      const next = !prev;
      try { localStorage.setItem(MINIMIZED_STORAGE_KEY, next ? '1' : '0'); } catch { /* ignore */ }
      return next;
    });
  };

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
  const windOk = windVal === null || windVal <= effectiveConfig.maxWindSpeed;
  const waveOk = summary.peakWaveCm === null || summary.peakWaveCm <= effectiveConfig.maxWaveCm;
  const withinAllowedLimit = summary.evaluation.status !== 'EXCEEDED' && windOk && waveOk;

  return (
    <section
      aria-label="תחזית ים, רוח וגלים"
      className={`rounded-3xl border ${minimized ? 'p-3 sm:p-3.5' : 'p-4 space-y-3.5'} shadow-[0_12px_28px_-14px_rgba(12,74,110,0.18)] print:hidden ${st.wrap}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-sm ${st.badge}`}>
            <StatusIcon size={18} />
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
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
                  const tone = (t.impact === 'ENDANGERS' && !withinAllowedLimit) ? 'text-red-800 font-bold' : 'text-emerald-800 font-bold';
                  return (
                    <div key={`${t.metric}-${t.direction}`} className={`flex items-start gap-1.5 text-xs ${tone}`}>
                      <Icon size={14} className="shrink-0 mt-0.5" />
                      <span>{t.message}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {!summary.isForecastLimitedRange && summary.rainContext && (
              <div className={`flex items-start gap-1.5 text-xs pt-0.5 ${summary.rainContext.hasRain ? 'text-sky-900 font-semibold' : 'text-slate-600 font-medium'}`}>
                <CloudRain size={14} className={`shrink-0 mt-0.5 ${summary.rainContext.hasRain ? 'text-sky-700' : 'text-slate-400'}`} />
                <span>{summary.rainContext.detailText}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600 font-semibold pt-0.5 tabular-nums">
              <span>{summary.displayDate} · {summary.endTime ? `${summary.startTime}–${summary.endTime}` : summary.startTime}</span>
              <span>· {summary.locationName}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!summary.isForecastLimitedRange && (
            <button
              type="button"
              onClick={toggleMinimized}
              aria-expanded={!minimized}
              aria-label={minimized ? 'הרחב פרטי תחזית ים' : 'צמצם תחזית ים'}
              title={minimized ? 'הרחב תחזית' : 'צמצם תחזית'}
              className="min-h-[36px] min-w-[36px] rounded-xl tile-3d text-slate-600 hover:text-brand-700 flex items-center justify-center shrink-0"
            >
              {minimized ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>
          )}
          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            aria-label="רענן תחזית ים"
            title="רענן תחזית ים"
            className="min-h-[36px] min-w-[36px] rounded-xl tile-3d text-slate-600 disabled:opacity-50 flex items-center justify-center shrink-0"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin text-brand-600' : ''} />
          </button>
        </div>
      </div>

      {!summary.isForecastLimitedRange && !minimized && (
        <>
          <SeaForecastMetricsGrid
            summary={summary} effectiveConfig={effectiveConfig} windVal={windVal} gustVal={gustVal}
            unitLabel={unitLabel} compact={compact} waveTrend={waveTrend} windTrend={windTrend}
            withinAllowedLimit={withinAllowedLimit} flatSeaMaxWaveCm={activityProfile.flatSeaMaxWaveCm}
          />
          <SeaHourlyStrip
            hourlyWindow={summary.hourlyWindow} startTime={summary.startTime} endTime={summary.endTime}
            windUnit={effectiveConfig.windUnit} unitLabel={unitLabel} maxWaveCm={effectiveConfig.maxWaveCm}
            maxWindSpeed={effectiveConfig.maxWindSpeed} evaluationStatus={summary.evaluation.status}
            trends={trends} profile={activityProfile}
          />
        </>
      )}
    </section>
  );
};
