import React from 'react';
import { Bike, Compass, Mountain, Waves } from 'lucide-react';
import { Club } from '../../types';
import { ClubActivityDomain } from '../../services/clubTerminologyService';
import { ClubVisualPalette, resolveClubVisualPalette } from '../../services/clubVisualPalette';

interface ClubEmblemTileProps {
  club: Club;
  palette?: ClubVisualPalette;
  isNextUpcoming?: boolean;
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

const renderDomainIcon = (domain: ClubActivityDomain): React.ReactNode => {
  switch (domain) {
    case 'SAILING': return <SailEmblemSvg />;
    case 'KAYAK': return <KayakEmblemSvg />;
    case 'CYCLING': return <Bike size={30} className="text-white" />;
    case 'CLIMBING': return <Mountain size={30} className="text-white" />;
    case 'NAVIGATION': return <Compass size={30} className="text-white" />;
    default: return <Waves size={30} className="text-white" />;
  }
};

export const ClubEmblemTile: React.FC<ClubEmblemTileProps> = ({ club, palette, isNextUpcoming = false, onSelect }) => {
  const visual = palette || resolveClubVisualPalette(club);
  const highlightCls = isNextUpcoming
    ? 'ring-2 ring-sky-300/75 border-sky-300/90 shadow-[0_0_24px_-4px_rgba(56,189,248,0.45),0_10px_20px_-10px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.98)]'
    : 'shadow-[0_10px_20px_-10px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.95)]';

  return (
    <button
      type="button"
      onClick={() => onSelect(club.id)}
      title={isNextUpcoming ? 'הפעילות הקרובה ביותר' : undefined}
      className={`group relative rounded-[28px] border border-b-[4px] ${highlightCls} p-4 sm:p-5 flex flex-col items-center justify-center gap-3.5 text-center min-h-[144px] hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-4 focus:ring-sky-200 ${visual.tileBgTint}`}
    >
      <span
        className={`w-[72px] h-[72px] rounded-[22px] bg-gradient-to-b ${visual.medallionBg} ${visual.medallionShadow} border border-white/50 flex items-center justify-center transition-transform duration-150 group-hover:scale-105`}
      >
        {renderDomainIcon(visual.domain)}
      </span>
      <span className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug line-clamp-2">
        {club.label}
      </span>
    </button>
  );
};
