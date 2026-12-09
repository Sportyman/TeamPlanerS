import { Club } from '../types';
import { ClubActivityDomain, resolveClubTerminology } from './clubTerminologyService';

export interface ClubVisualPalette {
  domain: ClubActivityDomain;
  medallionBg: string;
  medallionShadow: string;
  smallIconShadow: string;
  tileBgTint: string;
  cardBorderTop: string;
  roleTextClass: string;
  ctaGradient: string;
}

const DOMAIN_SHADES: Record<ClubActivityDomain, Omit<ClubVisualPalette, 'domain'>[]> = {
  SAILING: [
    { medallionBg: 'from-sky-400 to-blue-600', medallionShadow: 'shadow-[0_5px_0_#075985,0_12px_20px_-8px_rgba(2,132,199,0.5)]', smallIconShadow: 'shadow-[0_3px_0_#075985]', tileBgTint: 'bg-gradient-to-b from-white to-sky-50/70 border-sky-200/80', cardBorderTop: 'border-t-4 border-t-sky-500', roleTextClass: 'text-sky-700', ctaGradient: 'bg-gradient-to-b from-sky-500 to-blue-600 shadow-[0_3px_0_#1D4ED8] hover:brightness-105' },
    { medallionBg: 'from-blue-500 to-indigo-700', medallionShadow: 'shadow-[0_5px_0_#312E81,0_12px_20px_-8px_rgba(59,130,246,0.48)]', smallIconShadow: 'shadow-[0_3px_0_#312E81]', tileBgTint: 'bg-gradient-to-b from-white to-blue-50/75 border-blue-200/80', cardBorderTop: 'border-t-4 border-t-blue-600', roleTextClass: 'text-blue-700', ctaGradient: 'bg-gradient-to-b from-blue-500 to-indigo-700 shadow-[0_3px_0_#312E81] hover:brightness-105' },
    { medallionBg: 'from-indigo-400 to-blue-800', medallionShadow: 'shadow-[0_5px_0_#1E3A8A,0_12px_20px_-8px_rgba(67,56,202,0.48)]', smallIconShadow: 'shadow-[0_3px_0_#1E3A8A]', tileBgTint: 'bg-gradient-to-b from-white to-indigo-50/75 border-indigo-200/80', cardBorderTop: 'border-t-4 border-t-indigo-600', roleTextClass: 'text-indigo-700', ctaGradient: 'bg-gradient-to-b from-indigo-500 to-blue-800 shadow-[0_3px_0_#1E3A8A] hover:brightness-105' },
    { medallionBg: 'from-cyan-500 to-blue-600', medallionShadow: 'shadow-[0_5px_0_#0369A1,0_12px_20px_-8px_rgba(6,182,212,0.46)]', smallIconShadow: 'shadow-[0_3px_0_#0369A1]', tileBgTint: 'bg-gradient-to-b from-white to-cyan-50/70 border-cyan-200/80', cardBorderTop: 'border-t-4 border-t-cyan-600', roleTextClass: 'text-cyan-800', ctaGradient: 'bg-gradient-to-b from-cyan-500 to-blue-600 shadow-[0_3px_0_#0369A1] hover:brightness-105' },
    { medallionBg: 'from-slate-600 to-blue-900', medallionShadow: 'shadow-[0_5px_0_#172554,0_12px_20px_-8px_rgba(30,58,138,0.48)]', smallIconShadow: 'shadow-[0_3px_0_#172554]', tileBgTint: 'bg-gradient-to-b from-white to-slate-100/75 border-slate-300/80', cardBorderTop: 'border-t-4 border-t-slate-700', roleTextClass: 'text-slate-700', ctaGradient: 'bg-gradient-to-b from-slate-600 to-blue-900 shadow-[0_3px_0_#172554] hover:brightness-105' },
  ],
  KAYAK: [
    { medallionBg: 'from-cyan-400 to-teal-600', medallionShadow: 'shadow-[0_5px_0_#115E59,0_12px_20px_-8px_rgba(13,148,136,0.48)]', smallIconShadow: 'shadow-[0_3px_0_#115E59]', tileBgTint: 'bg-gradient-to-b from-white to-teal-50/75 border-teal-200/80', cardBorderTop: 'border-t-4 border-t-teal-500', roleTextClass: 'text-teal-700', ctaGradient: 'bg-gradient-to-b from-teal-500 to-teal-700 shadow-[0_3px_0_#115E59] hover:brightness-105' },
    { medallionBg: 'from-teal-400 to-emerald-700', medallionShadow: 'shadow-[0_5px_0_#065F46,0_12px_20px_-8px_rgba(5,150,105,0.46)]', smallIconShadow: 'shadow-[0_3px_0_#065F46]', tileBgTint: 'bg-gradient-to-b from-white to-emerald-50/75 border-emerald-200/80', cardBorderTop: 'border-t-4 border-t-emerald-600', roleTextClass: 'text-emerald-700', ctaGradient: 'bg-gradient-to-b from-emerald-500 to-teal-700 shadow-[0_3px_0_#065F46] hover:brightness-105' },
    { medallionBg: 'from-cyan-500 to-sky-700', medallionShadow: 'shadow-[0_5px_0_#0369A1,0_12px_20px_-8px_rgba(8,145,178,0.46)]', smallIconShadow: 'shadow-[0_3px_0_#0369A1]', tileBgTint: 'bg-gradient-to-b from-white to-cyan-50/75 border-cyan-200/80', cardBorderTop: 'border-t-4 border-t-cyan-600', roleTextClass: 'text-cyan-800', ctaGradient: 'bg-gradient-to-b from-cyan-500 to-sky-700 shadow-[0_3px_0_#0369A1] hover:brightness-105' },
    { medallionBg: 'from-emerald-400 to-teal-800', medallionShadow: 'shadow-[0_5px_0_#134E4A,0_12px_20px_-8px_rgba(15,118,110,0.48)]', smallIconShadow: 'shadow-[0_3px_0_#134E4A]', tileBgTint: 'bg-gradient-to-b from-white to-teal-100/55 border-teal-300/80', cardBorderTop: 'border-t-4 border-t-teal-700', roleTextClass: 'text-teal-800', ctaGradient: 'bg-gradient-to-b from-teal-600 to-emerald-800 shadow-[0_3px_0_#134E4A] hover:brightness-105' },
    { medallionBg: 'from-sky-400 to-teal-600', medallionShadow: 'shadow-[0_5px_0_#0F766E,0_12px_20px_-8px_rgba(14,165,233,0.44)]', smallIconShadow: 'shadow-[0_3px_0_#0F766E]', tileBgTint: 'bg-gradient-to-b from-white to-sky-50/70 border-teal-200/80', cardBorderTop: 'border-t-4 border-t-sky-500', roleTextClass: 'text-sky-700', ctaGradient: 'bg-gradient-to-b from-sky-500 to-teal-600 shadow-[0_3px_0_#0F766E] hover:brightness-105' },
  ],
  SUP: [
    { medallionBg: 'from-emerald-400 to-teal-600', medallionShadow: 'shadow-[0_5px_0_#0F766E,0_12px_20px_-8px_rgba(16,185,129,0.45)]', smallIconShadow: 'shadow-[0_3px_0_#0F766E]', tileBgTint: 'bg-gradient-to-b from-white to-emerald-50/70 border-emerald-200/80', cardBorderTop: 'border-t-4 border-t-emerald-500', roleTextClass: 'text-emerald-700', ctaGradient: 'bg-gradient-to-b from-emerald-500 to-teal-600 shadow-[0_3px_0_#0F766E] hover:brightness-105' },
    { medallionBg: 'from-teal-500 to-green-700', medallionShadow: 'shadow-[0_5px_0_#14532D,0_12px_20px_-8px_rgba(21,128,61,0.45)]', smallIconShadow: 'shadow-[0_3px_0_#14532D]', tileBgTint: 'bg-gradient-to-b from-white to-green-50/70 border-green-200/80', cardBorderTop: 'border-t-4 border-t-green-600', roleTextClass: 'text-green-700', ctaGradient: 'bg-gradient-to-b from-teal-500 to-green-700 shadow-[0_3px_0_#14532D] hover:brightness-105' },
  ],
  CYCLING: [
    { medallionBg: 'from-amber-400 to-orange-600', medallionShadow: 'shadow-[0_5px_0_#9A3412,0_12px_20px_-8px_rgba(234,88,12,0.44)]', smallIconShadow: 'shadow-[0_3px_0_#9A3412]', tileBgTint: 'bg-gradient-to-b from-white to-orange-50/75 border-orange-200/80', cardBorderTop: 'border-t-4 border-t-orange-500', roleTextClass: 'text-orange-700', ctaGradient: 'bg-gradient-to-b from-amber-500 to-orange-600 shadow-[0_3px_0_#9A3412] hover:brightness-105' },
    { medallionBg: 'from-orange-400 to-red-600', medallionShadow: 'shadow-[0_5px_0_#991B1B,0_12px_20px_-8px_rgba(220,38,38,0.42)]', smallIconShadow: 'shadow-[0_3px_0_#991B1B]', tileBgTint: 'bg-gradient-to-b from-white to-rose-50/70 border-orange-200/80', cardBorderTop: 'border-t-4 border-t-red-500', roleTextClass: 'text-red-700', ctaGradient: 'bg-gradient-to-b from-orange-500 to-red-600 shadow-[0_3px_0_#991B1B] hover:brightness-105' },
    { medallionBg: 'from-yellow-400 to-amber-600', medallionShadow: 'shadow-[0_5px_0_#92400E,0_12px_20px_-8px_rgba(217,119,6,0.42)]', smallIconShadow: 'shadow-[0_3px_0_#92400E]', tileBgTint: 'bg-gradient-to-b from-white to-amber-50/75 border-amber-200/80', cardBorderTop: 'border-t-4 border-t-amber-500', roleTextClass: 'text-amber-800', ctaGradient: 'bg-gradient-to-b from-amber-400 to-amber-600 shadow-[0_3px_0_#92400E] hover:brightness-105' },
  ],
  CLIMBING: [
    { medallionBg: 'from-emerald-500 to-green-700', medallionShadow: 'shadow-[0_5px_0_#065F46,0_12px_20px_-8px_rgba(5,150,105,0.44)]', smallIconShadow: 'shadow-[0_3px_0_#065F46]', tileBgTint: 'bg-gradient-to-b from-white to-emerald-50/70 border-emerald-200/80', cardBorderTop: 'border-t-4 border-t-emerald-600', roleTextClass: 'text-emerald-700', ctaGradient: 'bg-gradient-to-b from-emerald-500 to-green-700 shadow-[0_3px_0_#065F46] hover:brightness-105' },
    { medallionBg: 'from-lime-500 to-emerald-700', medallionShadow: 'shadow-[0_5px_0_#14532D,0_12px_20px_-8px_rgba(101,163,13,0.42)]', smallIconShadow: 'shadow-[0_3px_0_#14532D]', tileBgTint: 'bg-gradient-to-b from-white to-lime-50/70 border-lime-200/80', cardBorderTop: 'border-t-4 border-t-lime-600', roleTextClass: 'text-lime-800', ctaGradient: 'bg-gradient-to-b from-lime-500 to-emerald-700 shadow-[0_3px_0_#14532D] hover:brightness-105' },
  ],
  NAVIGATION: [
    { medallionBg: 'from-indigo-400 to-violet-700', medallionShadow: 'shadow-[0_5px_0_#4C1D95,0_12px_20px_-8px_rgba(109,40,217,0.44)]', smallIconShadow: 'shadow-[0_3px_0_#4C1D95]', tileBgTint: 'bg-gradient-to-b from-white to-violet-50/70 border-violet-200/80', cardBorderTop: 'border-t-4 border-t-violet-600', roleTextClass: 'text-violet-700', ctaGradient: 'bg-gradient-to-b from-indigo-500 to-violet-700 shadow-[0_3px_0_#4C1D95] hover:brightness-105' },
    { medallionBg: 'from-violet-500 to-purple-700', medallionShadow: 'shadow-[0_5px_0_#581C87,0_12px_20px_-8px_rgba(126,34,206,0.44)]', smallIconShadow: 'shadow-[0_3px_0_#581C87]', tileBgTint: 'bg-gradient-to-b from-white to-purple-50/70 border-purple-200/80', cardBorderTop: 'border-t-4 border-t-purple-600', roleTextClass: 'text-purple-700', ctaGradient: 'bg-gradient-to-b from-violet-500 to-purple-700 shadow-[0_3px_0_#581C87] hover:brightness-105' },
  ],
  GENERIC: [
    { medallionBg: 'from-purple-400 to-indigo-600', medallionShadow: 'shadow-[0_5px_0_#3730A3,0_12px_20px_-8px_rgba(99,102,241,0.44)]', smallIconShadow: 'shadow-[0_3px_0_#3730A3]', tileBgTint: 'bg-gradient-to-b from-white to-purple-50/70 border-purple-200/80', cardBorderTop: 'border-t-4 border-t-purple-500', roleTextClass: 'text-purple-700', ctaGradient: 'bg-gradient-to-b from-purple-500 to-indigo-600 shadow-[0_3px_0_#3730A3] hover:brightness-105' },
    { medallionBg: 'from-rose-400 to-pink-600', medallionShadow: 'shadow-[0_5px_0_#9D174D,0_12px_20px_-8px_rgba(225,29,72,0.42)]', smallIconShadow: 'shadow-[0_3px_0_#9D174D]', tileBgTint: 'bg-gradient-to-b from-white to-rose-50/70 border-rose-200/80', cardBorderTop: 'border-t-4 border-t-rose-500', roleTextClass: 'text-rose-700', ctaGradient: 'bg-gradient-to-b from-rose-500 to-pink-600 shadow-[0_3px_0_#9D174D] hover:brightness-105' },
    { medallionBg: 'from-slate-500 to-slate-700', medallionShadow: 'shadow-[0_5px_0_#1E293B,0_12px_20px_-8px_rgba(51,65,85,0.42)]', smallIconShadow: 'shadow-[0_3px_0_#1E293B]', tileBgTint: 'bg-gradient-to-b from-white to-slate-100/75 border-slate-200/90', cardBorderTop: 'border-t-4 border-t-slate-600', roleTextClass: 'text-slate-700', ctaGradient: 'bg-gradient-to-b from-slate-600 to-slate-800 shadow-[0_3px_0_#1E293B] hover:brightness-105' },
  ],
};

const hashString = (value: string): number => {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h);
};

export const resolveClubVisualPalette = (
  club: Pick<Club, 'id' | 'label' | 'domainId'>,
  shadeIndex?: number
): ClubVisualPalette => {
  const { domain } = resolveClubTerminology(club);
  const shades = DOMAIN_SHADES[domain] || DOMAIN_SHADES.GENERIC;
  const idx = shadeIndex !== undefined ? shadeIndex : hashString(club.id || club.label);
  const shade = shades[idx % shades.length];
  return { domain, ...shade };
};

export const buildClubPaletteMap = (clubs: Club[]): Map<string, ClubVisualPalette> => {
  const counters = new Map<ClubActivityDomain, number>();
  const map = new Map<string, ClubVisualPalette>();
  clubs.forEach((club) => {
    const { domain } = resolveClubTerminology(club);
    const idx = counters.get(domain) || 0;
    counters.set(domain, idx + 1);
    map.set(club.id, resolveClubVisualPalette(club, idx));
  });
  return map;
};
