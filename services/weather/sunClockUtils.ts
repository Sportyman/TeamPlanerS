import { DayPhase } from '../../types/weather';

export interface DailySunWindow {
  date: string;
  sunriseMin: number;
  sunsetMin: number;
}

const ilClockFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jerusalem',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export const getIsraelClockNow = (): {
  isoDate: string;
  hourStr: string;
  minuteStr: string;
  slot15Iso: string;
  hourIso: string;
  minutesOfDay: number;
} => {
  const parts = ilClockFmt.formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  const hh = Number(get('hour')) % 24;
  const mm = Number(get('minute')) % 60;
  const hourStr = String(hh).padStart(2, '0');
  const minuteStr = String(mm).padStart(2, '0');
  const q15 = String(Math.floor(mm / 15) * 15).padStart(2, '0');
  const isoDate = `${get('year')}-${get('month')}-${get('day')}`;
  return {
    isoDate,
    hourStr,
    minuteStr,
    slot15Iso: `${isoDate}T${hourStr}:${q15}`,
    hourIso: `${isoDate}T${hourStr}:00`,
    minutesOfDay: hh * 60 + mm,
  };
};

export const resolveDayPhase = (
  minutesOfDay: number,
  sun: DailySunWindow | undefined,
  isDayFallback: boolean | null
): DayPhase | null => {
  if (!sun) return isDayFallback === false ? 'NIGHT' : isDayFallback === true ? 'DAY' : null;
  const { sunriseMin, sunsetMin } = sun;
  if (minutesOfDay >= sunriseMin - 45 && minutesOfDay < sunriseMin + 20) return 'DAWN';
  if (minutesOfDay >= sunriseMin + 20 && minutesOfDay < sunsetMin - 15) return 'DAY';
  if (minutesOfDay >= sunsetMin - 15 && minutesOfDay <= sunsetMin + 35) return 'DUSK';
  return 'NIGHT';
};

export const buildSunMap = (atmosJson: any): Record<string, DailySunWindow> => {
  const parseMin = (iso?: string): number | null => {
    if (!iso || iso.length < 16) return null;
    const h = Number(iso.slice(11, 13));
    const m = Number(iso.slice(14, 16));
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
  };
  const dates: string[] = atmosJson?.daily?.time || [];
  const sunrises: string[] = atmosJson?.daily?.sunrise || [];
  const sunsets: string[] = atmosJson?.daily?.sunset || [];
  const out: Record<string, DailySunWindow> = {};
  dates.forEach((d, idx) => {
    const sr = parseMin(sunrises[idx]);
    const ss = parseMin(sunsets[idx]);
    if (d && sr !== null && ss !== null) out[d] = { date: d, sunriseMin: sr, sunsetMin: ss };
  });
  return out;
};
