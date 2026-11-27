import React from 'react';
import { Bike, Compass, Mountain, Waves } from 'lucide-react';
import { Club } from '../../types';

interface ClubEmblemTileProps {
  club: Club;
  onSelect: (clubId: string) => void;
}

const SailEmblemSvg: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none" aria-hidden="true">
    <path d="M20 5 L31 24 H20 V5 Z" fill="#FFFFFF" />
    <path d="M18 9 L9 24 H18 V9 Z" fill="#BAE6FD" />
    <path d="M6 27 H34 L30 33 H10 L6 27 Z" fill="#E0F2FE" />
  </svg>
);

const KayakEmblemSvg: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none" aria-hidden="true">
    <path d="M8 24 Q20 18 32 24 Q20 30 8 24 Z" fill="#FFFFFF" />
    <path d="M11 11 L29 29" stroke="#FDE68A" strokeWidth="2.8" strokeLinecap="round" />
    <ellipse cx="10.5" cy="10.5" rx="3.2" ry="1.8" transform="rotate(-45 10.5 10.5)" fill="#FED7AA" />
    <ellipse cx="29.5" cy="29.5" rx="3.2" ry="1.8" transform="rotate(-45 29.5 29.5)" fill="#FED7AA" />
  </svg>
);

const resolveClubVisual = (club: Club) => {
  const id = (club.id || '').toUpperCase();
  const label = club.label || '';

  if (id === 'SAILING' || label.includes('שייט')) {
    return {
      medallionBg: 'from-sky-400 to-brand-700',
      medallionShadow: 'shadow-[0_5px_0_#075985,0_12px_20px_-8px_rgba(2,132,199,0.5)]',
      icon: <SailEmblemSvg />,
    };
  }
  if (id === 'KAYAKS' || label.includes('קייאק') || label.includes('קאיאק') || label.includes('חתירה')) {
    return {
      medallionBg: 'from-cyan-400 to-teal-600',
      medallionShadow: 'shadow-[0_5px_0_#115E59,0_12px_20px_-8px_rgba(13,148,136,0.45)]',
      icon: <KayakEmblemSvg />,
    };
  }
  if (label.includes('אופנ') || label.includes('רכיבה')) {
    return {
      medallionBg: 'from-amber-400 to-orange-600',
      medallionShadow: 'shadow-[0_5px_0_#9A3412,0_12px_20px_-8px_rgba(234,88,12,0.42)]',
      icon: <Bike size={30} className="text-white" />,
    };
  }
  if (label.includes('טיפוס') || label.includes('סנפלינג') || label.includes('הרים')) {
    return {
      medallionBg: 'from-emerald-400 to-emerald-700',
      medallionShadow: 'shadow-[0_5px_0_#065F46,0_12px_20px_-8px_rgba(5,150,105,0.42)]',
      icon: <Mountain size={30} className="text-white" />,
    };
  }
  if (label.includes('ניווט') || label.includes('צלילה')) {
    return {
      medallionBg: 'from-indigo-400 to-blue-700',
      medallionShadow: 'shadow-[0_5px_0_#1E3A8A,0_12px_20px_-8px_rgba(29,78,216,0.42)]',
      icon: <Compass size={30} className="text-white" />,
    };
  }

  return {
    medallionBg: 'from-sky-400 to-sky-700',
    medallionShadow: 'shadow-[0_5px_0_#0369A1,0_12px_20px_-8px_rgba(3,105,161,0.42)]',
    icon: <Waves size={30} className="text-white" />,
  };
};

export const ClubEmblemTile: React.FC<ClubEmblemTileProps> = ({ club, onSelect }) => {
  const { medallionBg, medallionShadow, icon } = resolveClubVisual(club);

  return (
    <button
      type="button"
      onClick={() => onSelect(club.id)}
      className="group tile-3d rounded-[28px] p-4 sm:p-5 flex flex-col items-center justify-center gap-3.5 text-center min-h-[144px] hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-sky-200"
    >
      <span
        className={`w-[72px] h-[72px] rounded-[22px] bg-gradient-to-b ${medallionBg} ${medallionShadow} border border-white/50 flex items-center justify-center transition-transform duration-150 group-hover:scale-105`}
      >
        {icon}
      </span>
      <span className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug line-clamp-2">
        {club.label}
      </span>
    </button>
  );
};
