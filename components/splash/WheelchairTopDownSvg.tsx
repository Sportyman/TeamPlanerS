import React from 'react';

interface WheelchairTopDownSvgProps {
  className?: string;
}

export const WheelchairTopDownSvg: React.FC<WheelchairTopDownSvgProps> = ({ className = 'w-11 h-11' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Front caster forks & wheels pointing UPWARD toward top of screen */}
    <rect x="19" y="5" width="5" height="10" rx="2.5" fill="#E0F2FE" stroke="#FFFFFF" strokeWidth="1.5" />
    <rect x="40" y="5" width="5" height="10" rx="2.5" fill="#E0F2FE" stroke="#FFFFFF" strokeWidth="1.5" />
    <path d="M21.5 14 V19" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M42.5 14 V19" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />

    {/* Front footplate */}
    <path
      d="M21 17.5 C21 15.8 22.5 14.5 24.5 14.5 H39.5 C41.5 14.5 43 15.8 43 17.5 L41.5 22.5 H22.5 L21 17.5 Z"
      fill="#38BDF8"
      stroke="#FFFFFF"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />

    {/* Left & right main drive wheels (overhead side profile) */}
    <rect x="7" y="21" width="7" height="29" rx="3.5" fill="#0C4A6E" stroke="#FFFFFF" strokeWidth="2" />
    <rect x="50" y="21" width="7" height="29" rx="3.5" fill="#0C4A6E" stroke="#FFFFFF" strokeWidth="2" />
    {/* Outer silver push hand-rims */}
    <path d="M5 24.5 V46.5" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
    <path d="M59 24.5 V46.5" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
    {/* Axle cross bar */}
    <path d="M14 35.5 H50" stroke="#7DD3FC" strokeWidth="2.5" strokeLinecap="round" />

    {/* Contoured seat cushion */}
    <rect x="18" y="22" width="28" height="24" rx="5" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.8" />
    {/* Armrests */}
    <rect x="15" y="24" width="4" height="20" rx="2" fill="#0369A1" stroke="#FFFFFF" strokeWidth="1.4" />
    <rect x="45" y="24" width="4" height="20" rx="2" fill="#0369A1" stroke="#FFFFFF" strokeWidth="1.4" />

    {/* Backrest bolster & push handles at rear (bottom) */}
    <rect x="17.5" y="45" width="29" height="6.5" rx="3.25" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.8" />
    <path d="M21 51.5 V57" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    <path d="M43 51.5 V57" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
