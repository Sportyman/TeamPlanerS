import React from 'react';

export const StitchSeaBackdrop: React.FC = () => (
  <svg
    className="absolute inset-0 w-full h-full pointer-events-none select-none"
    viewBox="0 0 390 844"
    preserveAspectRatio="xMidYMid slice"
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <radialGradient
        id="sunWash"
        cx="0"
        cy="0"
        r="1"
        gradientUnits="userSpaceOnUse"
        gradientTransform="translate(280 250) rotate(135) scale(210)"
      >
        <stop offset="0%" stopColor="#FED7AA" stopOpacity="0.55" />
        <stop offset="55%" stopColor="#FFEDD5" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#FAFCFF" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="seaWashTop" x1="0" y1="390" x2="390" y2="844" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id="seaWashDeep" x1="0" y1="490" x2="390" y2="844" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.5" />
      </linearGradient>
      <linearGradient id="amberReflection" x1="185" y1="495" x2="185" y2="620" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB923C" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
      </linearGradient>
    </defs>

    <circle cx="280" cy="250" r="210" fill="url(#sunWash)" />

    <g className="animate-wind">
      <path d="M-15 268 Q65 256 145 265" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.35" />
      <path d="M-10 284 Q55 278 135 282" stroke="#FB923C" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.3" />
      <path d="M-20 300 Q60 296 125 299" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.35" />
      <path d="M295 255 Q345 245 405 252" stroke="#FB923C" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.25" strokeDasharray="14 8" />
    </g>

    <path d="M-20 425 C70 395, 135 450, 185 478 C235 450, 305 395, 410 425 L410 860 L-20 860 Z" fill="url(#seaWashTop)" />
    <path d="M-20 485 C80 460, 140 518, 185 524 C230 518, 295 455, 410 490 L410 860 L-20 860 Z" fill="url(#seaWashDeep)" />

    <ellipse cx="185" cy="535" rx="68" ry="26" fill="url(#amberReflection)" />

    <g className="animate-ripple">
      <ellipse cx="185" cy="512" rx="46" ry="11" stroke="#38BDF8" strokeWidth="1.8" strokeOpacity="0.45" />
      <ellipse cx="185" cy="515" rx="76" ry="18" stroke="#7DD3FC" strokeWidth="1.4" strokeOpacity="0.4" strokeDasharray="24 10" />
      <ellipse cx="185" cy="518" rx="112" ry="24" stroke="#BAE6FD" strokeWidth="1.2" strokeOpacity="0.5" />
    </g>

    <circle cx="132" cy="492" r="3" fill="#38BDF8" fillOpacity="0.45" />
    <circle cx="122" cy="478" r="1.8" fill="#FB923C" fillOpacity="0.5" />
    <circle cx="242" cy="488" r="2.8" fill="#38BDF8" fillOpacity="0.4" />
    <circle cx="255" cy="474" r="1.6" fill="#FB923C" fillOpacity="0.45" />
    <circle cx="185" cy="536" r="2.2" fill="#0EA5E9" fillOpacity="0.35" />
  </svg>
);
