import { HourlyMarinePoint, RainSeverityLevel, SessionRainContext } from '../../types/weather';

export interface HourlyRainClassification {
  severity: RainSeverityLevel;
  rank: number;
  typeLabel: string;
  shortLabel: string;
  probPct: number | null;
  mm: number | null;
}

const roundMm = (val: number | null | undefined): number | null =>
  val !== null && val !== undefined && Number.isFinite(val) ? Math.round(val * 10) / 10 : null;

const cleanProb = (val: number | null | undefined): number | null =>
  val !== null && val !== undefined && Number.isFinite(val) ? Math.round(val) : null;

export const classifyHourlyRain = (pt: HourlyMarinePoint): HourlyRainClassification => {
  const code = pt.weatherCode ?? null;
  const mm = roundMm(pt.precipMm);
  const probPct = cleanProb(pt.precipProbPct);
  const mmVal = mm ?? 0;
  const probVal = probPct ?? 0;

  if (code !== null && code >= 95) {
    return { severity: 'STORM', rank: 7, typeLabel: 'סופת רעמים וגשם', shortLabel: 'סופת רעמים', probPct, mm };
  }
  if (code === 65 || code === 82 || mmVal >= 5) {
    return { severity: 'HEAVY', rank: 6, typeLabel: 'גשם כבד', shortLabel: 'גשם כבד', probPct, mm };
  }
  if (code !== null && code >= 71 && code <= 77) {
    return { severity: 'HEAVY', rank: 6, typeLabel: 'ברד / משקעים כבדים', shortLabel: 'ברד/משקעים', probPct, mm };
  }
  if (code === 80 || code === 81) {
    const label = code === 80 ? 'ממטרים קלים' : 'ממטרים לפרקים';
    return { severity: 'SHOWERS', rank: 5, typeLabel: label, shortLabel: 'ממטרים', probPct, mm };
  }
  if (code === 63 || code === 66 || code === 67 || (mmVal >= 1.5 && mmVal < 5)) {
    const label = code === 66 || code === 67 ? 'גשם קר בינוני' : 'גשם בינוני';
    return { severity: 'MODERATE', rank: 4, typeLabel: label, shortLabel: 'גשם בינוני', probPct, mm };
  }
  if (code === 61 || (mmVal >= 0.3 && mmVal < 1.5)) {
    return { severity: 'LIGHT', rank: 3, typeLabel: 'גשם קל', shortLabel: 'גשם קל', probPct, mm };
  }
  if (code === 51) {
    return { severity: 'DROPS', rank: 2, typeLabel: 'טיפות / טפטוף קל', shortLabel: 'טיפות', probPct, mm };
  }
  if ((code !== null && code >= 53 && code <= 57) || (mmVal > 0 && mmVal < 0.3)) {
    const isTiny = mmVal < 0.15;
    return {
      severity: 'DROPS',
      rank: 2,
      typeLabel: isTiny ? 'טיפות / טפטוף קל' : 'טפטוף מתמשך',
      shortLabel: isTiny ? 'טיפות' : 'טפטוף',
      probPct,
      mm,
    };
  }
  if (pt.isRainingNow) {
    return { severity: 'DROPS', rank: 2, typeLabel: 'טיפות / גשם קל', shortLabel: 'טיפות', probPct, mm };
  }
  if (probVal >= 30) {
    return { severity: 'TRACE', rank: 1, typeLabel: 'סיכוי לטיפות / גשם קל', shortLabel: 'סיכוי לגשם', probPct, mm };
  }
  if (probVal >= 15) {
    return { severity: 'TRACE', rank: 1, typeLabel: 'סיכוי נמוך לטיפות', shortLabel: 'סיכוי נמוך', probPct, mm };
  }
  return { severity: 'NONE', rank: 0, typeLabel: 'ללא גשם', shortLabel: 'ללא גשם', probPct, mm };
};

const formatRainHoursSpan = (hours: string[]): string | undefined => {
  if (hours.length === 0) return undefined;
  if (hours.length === 1) return hours[0];
  return `${hours[0]}–${hours[hours.length - 1]}`;
};

export const evaluateSessionRainContext = (windowPoints: HourlyMarinePoint[]): SessionRainContext => {
  if (windowPoints.length === 0) {
    return {
      hasRain: false,
      severity: 'NONE',
      typeLabel: 'ללא צפי לגשם',
      shortLabel: 'ללא גשם',
      detailText: 'ללא צפי לגשם בשעות הפעילות',
      metricsSubLabel: 'ללא גשם',
      maxProbPct: null,
      maxMm: null,
    };
  }

  const classified = windowPoints.map((pt) => ({ pt, info: classifyHourlyRain(pt) }));
  const peak = classified.reduce((best, cur) => (cur.info.rank > best.info.rank ? cur : best), classified[0]);

  const probs = classified.map((c) => c.info.probPct).filter((v): v is number => v !== null);
  const mms = classified.map((c) => c.info.mm).filter((v): v is number => v !== null);
  const maxProbPct = probs.length > 0 ? Math.max(...probs) : null;
  const maxMm = mms.length > 0 ? Math.round(Math.max(...mms) * 10) / 10 : null;

  const rainHours = classified
    .filter((c) => c.info.rank >= 2 || (c.info.probPct ?? 0) >= 25)
    .map((c) => c.pt.hourLabel);
  const rainHoursLabel = formatRainHoursSpan(rainHours);

  if (peak.info.severity === 'NONE') {
    return {
      hasRain: false,
      severity: 'NONE',
      typeLabel: 'ללא צפי לגשם',
      shortLabel: 'ללא גשם',
      detailText: 'ללא צפי לגשם בשעות הפעילות',
      metricsSubLabel: 'ללא גשם',
      maxProbPct,
      maxMm,
    };
  }

  const statParts: string[] = [];
  if (maxProbPct !== null && maxProbPct >= 15) statParts.push(`${maxProbPct}% סיכוי`);
  if (maxMm !== null && maxMm >= 0.1) statParts.push(`כ-${maxMm} מ"מ`);
  const statStr = statParts.length > 0 ? ` (${statParts.join(' · ')})` : '';
  const timeStr = rainHoursLabel ? ` סביב ${rainHoursLabel}` : ' בשעות הפעילות';

  const metricsParts: string[] = [peak.info.shortLabel];
  if (maxProbPct !== null && maxProbPct >= 15) metricsParts.push(`${maxProbPct}%`);
  if (maxMm !== null && maxMm >= 0.1) metricsParts.push(`${maxMm} מ"מ`);

  return {
    hasRain: true,
    severity: peak.info.severity,
    typeLabel: peak.info.typeLabel,
    shortLabel: peak.info.shortLabel,
    detailText: `צפוי ${peak.info.typeLabel}${timeStr}${statStr} — מידע להבנת התנאים (אינו תנאי סף)`,
    metricsSubLabel: metricsParts.join(' · '),
    maxProbPct,
    maxMm,
    rainHoursLabel,
  };
};

export const formatHourlyRainBadgeText = (pt: HourlyMarinePoint): { hasRain: boolean; text: string } => {
  const info = classifyHourlyRain(pt);
  if (info.severity === 'NONE') {
    return { hasRain: false, text: 'ללא גשם' };
  }
  const parts = [info.shortLabel];
  if (info.probPct !== null && info.probPct >= 15) parts.push(`${info.probPct}%`);
  if (info.mm !== null && info.mm >= 0.1) parts.push(`${info.mm} מ"מ`);
  return { hasRain: true, text: parts.join(' · ') };
};
