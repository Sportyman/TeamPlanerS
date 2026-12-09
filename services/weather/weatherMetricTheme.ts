export interface MetricCardTheme {
  cardClass: string;
  iconBgClass: string;
  iconShadowClass: string;
  accentTextClass: string;
}

const THEMES = {
  coolBlue: {
    cardClass:
      'bg-gradient-to-b from-white via-[#F1F6FF] to-[#DCEAFE] border-blue-200/90 border-b-[#8CB4EB] shadow-[0_10px_20px_-10px_rgba(37,99,235,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]',
    iconBgClass: 'from-blue-400 to-indigo-600',
    iconShadowClass: 'shadow-[0_3px_0_#1E40AF]',
    accentTextClass: 'text-blue-700',
  },
  calmSky: {
    cardClass:
      'bg-gradient-to-b from-white via-[#F4F9FF] to-[#E3F0FC] border-sky-200/90 border-b-[#94BEE5] shadow-[0_10px_20px_-10px_rgba(2,132,199,0.26),inset_0_1px_0_rgba(255,255,255,0.95)]',
    iconBgClass: 'from-sky-400 to-brand-600',
    iconShadowClass: 'shadow-[0_3px_0_#075985]',
    accentTextClass: 'text-brand-700',
  },
  calmTeal: {
    cardClass:
      'bg-gradient-to-b from-white via-[#F0FDFA] to-[#CCFBF1] border-teal-200/90 border-b-[#6DC5B8] shadow-[0_10px_20px_-10px_rgba(13,148,136,0.24),inset_0_1px_0_rgba(255,255,255,0.95)]',
    iconBgClass: 'from-teal-400 to-emerald-600',
    iconShadowClass: 'shadow-[0_3px_0_#0F766E]',
    accentTextClass: 'text-emerald-700',
  },
  moderateCyan: {
    cardClass:
      'bg-gradient-to-b from-white via-[#F1FBFF] to-[#DFF3FA] border-cyan-200/90 border-b-[#7CC5DF] shadow-[0_10px_20px_-10px_rgba(14,165,233,0.26),inset_0_1px_0_rgba(255,255,255,0.95)]',
    iconBgClass: 'from-cyan-400 to-sky-600',
    iconShadowClass: 'shadow-[0_3px_0_#0369A1]',
    accentTextClass: 'text-sky-700',
  },
  warmAmber: {
    cardClass:
      'bg-gradient-to-b from-white via-[#FFFBF0] to-[#FEF0C7] border-amber-200/90 border-b-[#E2BA64] shadow-[0_10px_20px_-10px_rgba(217,119,6,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]',
    iconBgClass: 'from-amber-400 to-amber-600',
    iconShadowClass: 'shadow-[0_3px_0_#B45309]',
    accentTextClass: 'text-amber-700',
  },
  hotRose: {
    cardClass:
      'bg-gradient-to-b from-white via-[#FFF5F2] to-[#FDE0D4] border-orange-200/90 border-b-[#E59775] shadow-[0_10px_20px_-10px_rgba(234,88,12,0.24),inset_0_1px_0_rgba(255,255,255,0.95)]',
    iconBgClass: 'from-orange-400 to-rose-600',
    iconShadowClass: 'shadow-[0_3px_0_#C2410C]',
    accentTextClass: 'text-rose-700',
  },
  alertRed: {
    cardClass:
      'bg-gradient-to-b from-white via-[#FFF5F6] to-[#FFE2E6] border-rose-200/90 border-b-[#E48E9A] shadow-[0_10px_20px_-10px_rgba(225,29,72,0.24),inset_0_1px_0_rgba(255,255,255,0.95)]',
    iconBgClass: 'from-rose-500 to-red-600',
    iconShadowClass: 'shadow-[0_3px_0_#9F1239]',
    accentTextClass: 'text-rose-700',
  },
} as const satisfies Record<string, MetricCardTheme>;

export const getWindMetricTheme = (windKnots: number | null): MetricCardTheme => {
  if (windKnots === null) return THEMES.calmSky;
  if (windKnots >= 22) return THEMES.alertRed;
  if (windKnots >= 16) return THEMES.warmAmber;
  if (windKnots >= 9) return THEMES.coolBlue;
  return THEMES.calmSky;
};

export const getWaveMetricTheme = (waveHeightCm: number | null): MetricCardTheme => {
  if (waveHeightCm === null) return THEMES.moderateCyan;
  if (waveHeightCm >= 95) return THEMES.alertRed;
  if (waveHeightCm >= 55) return THEMES.warmAmber;
  if (waveHeightCm <= 20) return THEMES.calmTeal;
  return THEMES.moderateCyan;
};

export const getTempMetricTheme = (tempC: number | null): MetricCardTheme => {
  if (tempC === null) return THEMES.calmSky;
  if (tempC >= 30) return THEMES.hotRose;
  if (tempC >= 25) return THEMES.warmAmber;
  if (tempC >= 18) return THEMES.calmTeal;
  return THEMES.coolBlue;
};
