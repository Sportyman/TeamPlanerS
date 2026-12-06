import React from 'react';
import { Bike, Compass, Mountain, Users, Waves } from 'lucide-react';
import { ClubActivityDomain } from '../../services/clubTerminologyService';

interface ClubDomainBadgeIconProps {
  domain: ClubActivityDomain;
  size?: 'sm' | 'md';
}

const SailIcon: React.FC = () => (
  <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
    <path d="M14 3 L22 18 H14 V3 Z" fill="currentColor" />
    <path d="M12.5 6 L6 18 H12.5 V6 Z" fill="currentColor" opacity="0.6" />
    <path d="M4 20.5 H24 L21 24.5 H7 L4 20.5 Z" fill="currentColor" opacity="0.85" />
  </svg>
);

const KayakIcon: React.FC = () => (
  <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
    <path d="M4 17 Q14 12.5 24 17 Q14 21.5 4 17 Z" fill="currentColor" />
    <path d="M7.5 7.5 L20.5 20.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
    <ellipse cx="7" cy="7" rx="2.4" ry="1.4" transform="rotate(-45 7 7)" fill="currentColor" opacity="0.7" />
    <ellipse cx="21" cy="21" rx="2.4" ry="1.4" transform="rotate(-45 21 21)" fill="currentColor" opacity="0.7" />
  </svg>
);

const DOMAIN_STYLE: Record<ClubActivityDomain, string> = {
  SAILING: 'bg-sky-50 text-sky-700 border-sky-200',
  KAYAK: 'bg-teal-50 text-teal-700 border-teal-200',
  SUP: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  CYCLING: 'bg-amber-50 text-amber-700 border-amber-200',
  CLIMBING: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  NAVIGATION: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  GENERIC: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const ClubDomainBadgeIcon: React.FC<ClubDomainBadgeIconProps> = ({ domain, size = 'md' }) => {
  const boxClass = size === 'sm' ? 'w-9 h-9 rounded-xl' : 'w-11 h-11 rounded-2xl';
  return (
    <div className={`inline-flex items-center justify-center border shrink-0 ${boxClass} ${DOMAIN_STYLE[domain]}`} aria-hidden="true">
      {domain === 'SAILING' && <SailIcon />}
      {domain === 'KAYAK' && <KayakIcon />}
      {domain === 'SUP' && <Waves size={21} />}
      {domain === 'CYCLING' && <Bike size={21} />}
      {domain === 'CLIMBING' && <Mountain size={21} />}
      {domain === 'NAVIGATION' && <Compass size={21} />}
      {domain === 'GENERIC' && <Users size={21} />}
    </div>
  );
};
