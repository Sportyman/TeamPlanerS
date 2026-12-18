import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, TrendingDown, TrendingUp } from 'lucide-react';
import { HourlyMarinePoint, SeaAlertEvaluation, SeaTrendNotice, WindUnit } from '../../types/weather';
import { toWindUnitValue } from '../../services/weather/weatherDefaults';
import { getWeatherConditionInfo } from '../../services/weather/weatherConditionFormat';
import { summarizeHourlyWindowTrends } from '../../services/weather/seaHourlyTrend';
import { formatHourlyRainBadgeText } from '../../services/weather/rainSummaryFormatter';
import { ActivityWeatherProfile } from '../../services/weather/activityWeatherProfiles';
import { WeatherConditionIcon } from './WeatherConditionIcon';

interface SeaHourlyStripProps {
  hourlyWindow: HourlyMarinePoint[];
  startTime: string;
  endTime?: string;
  windUnit: WindUnit;
  unitLabel: string;
  maxWaveCm?: number;
  maxWindSpeed?: number;
  evaluationStatus?: SeaAlertEvaluation['status'];
  trends?: SeaTrendNotice[];
  profile?: ActivityWeatherProfile;
}

export const SeaHourlyStrip: React.FC<SeaHourlyStripProps> = ({
  hourlyWindow,
  startTime,
  endTime,
  windUnit,
  unitLabel,
  maxWaveCm,
  maxWindSpeed,
  evaluationStatus,
  trends,
  profile,
}) => {
  const [expanded, setExpanded] = useState(false);
  const sH = Number((startTime || '8').split(':')[0]);
  const eH = endTime ? Math.max(sH, Number(endTime.split(':')[0])) : Math.min(23, sH + 2);
  const metricTrends = useMemo(
    () =>
      summarizeHourlyWindowTrends({
        hourlyWindow,
        windUnit,
        startH: sH,
        endH: eH,
        maxWaveCm,
        maxWindSpeed,
        evaluationStatus,
        flaggedTrends: trends,
        profile,
      }),
    [hourlyWindow, windUnit, sH, eH, maxWaveCm, maxWindSpeed, evaluationStatus, trends, profile]
  );

  if (hourlyWindow.length === 0) return null;
  const getTrendColor = (direction: 'RISING' | 'FALLING', withinLimit: boolean, dark: boolean) => {
    if (direction === 'FALLING' || withinLimit) return dark ? 'text-emerald-700' : 'text-emerald-600';
    if (evaluationStatus === 'EXCEEDED') return dark ? 'text-red-700' : 'text-red-600';
    return dark ? 'text-amber-700' : 'text-amber-600';
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button type="button" onClick={() => setExpanded((v) => !v)} className="text-[11px] font-bold text-slate-700 hover:text-slate-950 flex items-center gap-1.5 py-1">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>{expanded ? 'הסתר פירוט שעתי' : `פירוט שעתי לחלון הפעילות (${hourlyWindow.length} שעות)`}</span>
          {!expanded && metricTrends.length > 0 && (
            <span className="inline-flex items-center gap-1 mr-1">
              {metricTrends.map((t) => {
                const Icon = t.direction === 'RISING' ? TrendingUp : TrendingDown;
                return (
                  <span
                    key={t.metric}
                    title={t.shortLabel}
                    aria-label={t.shortLabel}
                    className={getTrendColor(t.direction, t.withinAllowedLimit, false)}
                  >
                    <Icon size={14} />
                  </span>
                );
              })}
            </span>
          )}
        </button>

        {expanded && metricTrends.length > 0 && (
          <div className="flex items-center gap-2.5 flex-wrap text-[11px] font-bold">
            {metricTrends.map((t) => {
              const Icon = t.direction === 'RISING' ? TrendingUp : TrendingDown;
              return (
                <span
                  key={t.metric}
                  className={`inline-flex items-center gap-1 ${getTrendColor(t.direction, t.withinAllowedLimit, true)}`}
                >
                  <Icon size={13} className="shrink-0" />
                  <span>{t.shortLabel}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {expanded && (
        <div className="space-y-1.5 mt-1.5">
          <div dir="rtl" className="flex items-stretch gap-2 overflow-x-auto pb-1.5 snap-x snap-mandatory">
            {hourlyWindow.map((pt) => {
              const w = toWindUnitValue(pt.windSpeedKmh, windUnit);
              const g = toWindUnitValue(pt.windGustsKmh, windUnit);
              const ptH = Number(pt.isoHour.slice(11, 13));
              const inSession = ptH >= sH && ptH <= eH;
              const rainBadge = formatHourlyRainBadgeText(pt);
              return (
                <div
                  key={pt.isoHour}
                  className={`min-w-[112px] flex-1 shrink-0 snap-start rounded-xl border px-2.5 py-2 tabular-nums space-y-1 flex flex-col justify-between ${inSession ? 'bg-white border-sky-300 shadow-2xs' : 'bg-white/75 border-slate-200/90'}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black text-slate-900">{pt.hourLabel}</span>
                    {inSession && <span className="text-[11px] font-extrabold text-sky-700 whitespace-nowrap">בפעילות</span>}
                  </div>
                  <div className="space-y-0.5 leading-snug">
                    <div className="text-xs font-bold text-sky-800 whitespace-nowrap">{pt.waveHeightCm !== null ? `גלים: ${pt.waveHeightCm} ס"מ` : 'גלים: —'}</div>
                    <div className="text-xs font-bold text-slate-900 whitespace-nowrap">{w !== null ? `רוח: ${w} ${unitLabel}` : 'רוח: —'}</div>
                    {g !== null && <div className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">{`משבים: ${g} ${unitLabel}`}</div>}
                    <div className={`text-[11px] truncate ${rainBadge.hasRain ? 'font-bold text-sky-700' : 'font-medium text-slate-400'}`}>
                      {rainBadge.text}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-slate-600 truncate">
                    <WeatherConditionIcon code={pt.weatherCode} isDay={pt.isDay} dayPhase={pt.dayPhase} size={12} />
                    <span className="truncate">
                      {pt.temperatureC !== null ? `${Math.round(pt.temperatureC)}° · ` : ''}
                      {getWeatherConditionInfo(pt.weatherCode, pt.isDay, pt.dayPhase).shortLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] font-medium text-slate-600">בדיקת הסף מבוצעת לפי השעות המסומנות &quot;בפעילות&quot; (גלים ורוח בלבד); מידע הגשם מוצג להבנת התנאים ואינו תנאי סף.</p>
        </div>
      )}
    </div>
  );
};
