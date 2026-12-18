import { DayPhase } from '../../types/weather';

export type WeatherConditionKind =
  | 'SUN'
  | 'DAWN_CLEAR'
  | 'DUSK_CLEAR'
  | 'NIGHT_CLEAR'
  | 'PARTLY_CLOUDY'
  | 'NIGHT_PARTLY_CLOUDY'
  | 'CLOUDY'
  | 'FOG'
  | 'DRIZZLE'
  | 'LIGHT_RAIN'
  | 'RAIN'
  | 'HEAVY_RAIN'
  | 'STORM'
  | 'UNKNOWN';

export interface WeatherConditionInfo {
  kind: WeatherConditionKind;
  label: string;
  shortLabel: string;
}

export const getWeatherConditionInfo = (
  code: number | null | undefined,
  isDay: boolean | null | undefined = true,
  dayPhase?: DayPhase | null
): WeatherConditionInfo => {
  if (code === null || code === undefined || !Number.isFinite(code)) {
    return { kind: 'UNKNOWN', label: 'נתוני מזג אוויר', shortLabel: 'מזג אוויר' };
  }
  const phase: DayPhase = dayPhase || (isDay === false ? 'NIGHT' : 'DAY');

  if (code === 0) {
    if (phase === 'DAWN') return { kind: 'DAWN_CLEAR', label: 'תחילת זריחה · בהיר', shortLabel: 'תחילת זריחה' };
    if (phase === 'DUSK') return { kind: 'DUSK_CLEAR', label: 'שקיעה · בהיר', shortLabel: 'שקיעה' };
    if (phase === 'NIGHT') return { kind: 'NIGHT_CLEAR', label: 'לילה בהיר', shortLabel: 'בהיר' };
    return { kind: 'SUN', label: 'שמש · בהיר', shortLabel: 'שמש' };
  }
  if (code === 1) {
    if (phase === 'DAWN') return { kind: 'DAWN_CLEAR', label: 'תחילת זריחה · מעט עננים', shortLabel: 'זריחה' };
    if (phase === 'DUSK') return { kind: 'DUSK_CLEAR', label: 'דמדומים · מעט עננים', shortLabel: 'שקיעה' };
    if (phase === 'NIGHT') return { kind: 'NIGHT_PARTLY_CLOUDY', label: 'לילה · מעט עננים', shortLabel: 'מעט עננים' };
    return { kind: 'PARTLY_CLOUDY', label: 'שמש ומעט עננים', shortLabel: 'שמש/עננים' };
  }
  if (code === 2) {
    const isDark = phase === 'NIGHT';
    return { kind: isDark ? 'NIGHT_PARTLY_CLOUDY' : 'PARTLY_CLOUDY', label: 'מעונן חלקית', shortLabel: 'מעונן חלקית' };
  }
  if (code === 3) return { kind: 'CLOUDY', label: 'מעונן', shortLabel: 'מעונן' };
  if (code === 45 || code === 48) return { kind: 'FOG', label: 'ערפל / אובך', shortLabel: 'ערפל' };
  if (code === 51) return { kind: 'DRIZZLE', label: 'טיפות / טפטוף קל', shortLabel: 'טיפות' };
  if (code >= 53 && code <= 57) return { kind: 'DRIZZLE', label: 'טפטוף מתמשך', shortLabel: 'טפטוף' };
  if (code === 61) return { kind: 'LIGHT_RAIN', label: 'גשם קל', shortLabel: 'גשם קל' };
  if (code === 80) return { kind: 'LIGHT_RAIN', label: 'ממטרים קלים', shortLabel: 'ממטרים קלים' };
  if (code === 63) return { kind: 'RAIN', label: 'גשם בינוני', shortLabel: 'גשם בינוני' };
  if (code === 81) return { kind: 'RAIN', label: 'ממטרים לפרקים', shortLabel: 'ממטרים' };
  if (code === 65 || code === 82) return { kind: 'HEAVY_RAIN', label: 'גשם כבד', shortLabel: 'גשם כבד' };
  if (code === 66 || code === 67) return { kind: 'RAIN', label: 'גשם קר', shortLabel: 'גשם קר' };
  if (code >= 71 && code <= 77) return { kind: 'RAIN', label: 'ברד / משקעים', shortLabel: 'משקעים' };
  if (code >= 95) return { kind: 'STORM', label: 'סופת רעמים וגשם', shortLabel: 'סופת רעמים' };
  return { kind: 'CLOUDY', label: 'מעונן', shortLabel: 'מעונן' };
};

export const pickPeakSeverityWeatherCode = (codes: Array<number | null | undefined>): number | null => {
  const valid = codes.filter((c): c is number => c !== null && c !== undefined && Number.isFinite(c));
  if (valid.length === 0) return null;
  return valid.reduce((worst, cur) => (cur > worst ? cur : worst), valid[0]);
};
