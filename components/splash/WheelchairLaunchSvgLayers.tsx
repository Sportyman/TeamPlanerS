import React, { useId } from 'react';

interface WheelchairLaunchSvgLayersProps {
  bgRef: React.RefObject<SVGSVGElement>;
  ringRef: React.RefObject<SVGSVGElement>;
  charRef: React.RefObject<SVGSVGElement>;
  isSmooth: boolean;
}

const SMOOTH_CLASS =
  'transition-[transform,opacity] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)]';

export const WheelchairLaunchSvgLayers: React.FC<WheelchairLaunchSvgLayersProps> = ({
  bgRef,
  ringRef,
  charRef,
  isSmooth,
}) => {
  const uid = useId().replace(/:/g, '');
  const glassBgId = `wakeGlassBg_${uid}`;
  const glossId = `wakeGloss_${uid}`;
  const ringOuterId = `wakeRingOuter_${uid}`;
  const ringInnerId = `wakeRingInner_${uid}`;
  const charBlueId = `wakeCharBlue_${uid}`;
  const dropShadowId = `wakeDropShadow_${uid}`;

  const layerCls = `absolute inset-0 w-full h-full pointer-events-none will-change-[transform,opacity] ${
    isSmooth ? SMOOTH_CLASS : ''
  }`;

  return (
    <>
      {/* Layer 1: Glassy disc background and specular highlight */}
      <svg ref={bgRef} className={layerCls} viewBox="0 0 400 400" aria-hidden="true">
        <defs>
          <radialGradient id={glassBgId} cx="50%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="68%" stopColor="#eaf4ff" />
            <stop offset="90%" stopColor="#b9dcff" />
            <stop offset="100%" stopColor="#7ebeff" />
          </radialGradient>
          <linearGradient id={glossId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="168" fill={`url(#${glassBgId})`} />
        <path d="M 60 190 A 145 145 0 0 1 340 190 C 280 225, 120 225, 60 190 Z" fill={`url(#${glossId})`} />
        <path
          d="M 88 128 A 132 132 0 0 1 168 78"
          fill="none"
          stroke="#ffffff"
          strokeWidth="8"
          strokeLinecap="round"
          opacity="0.85"
        />
      </svg>

      {/* Layer 2: Beveled 3D outer blue ring */}
      <svg ref={ringRef} className={layerCls} viewBox="0 0 400 400" aria-hidden="true">
        <defs>
          <linearGradient id={ringOuterId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#53b3ff" />
            <stop offset="50%" stopColor="#0066cc" />
            <stop offset="100%" stopColor="#003d82" />
          </linearGradient>
          <linearGradient id={ringInnerId} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#66bdff" />
            <stop offset="100%" stopColor="#004c99" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="182" fill="none" stroke={`url(#${ringOuterId})`} strokeWidth="18" />
        <circle cx="200" cy="200" r="171" fill="none" stroke={`url(#${ringInnerId})`} strokeWidth="6" />
        <circle cx="200" cy="200" r="191" fill="none" stroke="#85c8ff" strokeWidth="2" opacity="0.6" />
      </svg>

      {/* Layer 3: Top-down wheelchair character facing upward */}
      <svg ref={charRef} className={layerCls} viewBox="0 0 400 400" aria-hidden="true">
        <defs>
          <linearGradient id={charBlueId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1479e6" />
            <stop offset="55%" stopColor="#0455b5" />
            <stop offset="100%" stopColor="#02367a" />
          </linearGradient>
          <filter id={dropShadowId} x="-15%" y="-15%" width="130%" height="135%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#002255" floodOpacity="0.35" />
          </filter>
        </defs>
        <g fill={`url(#${charBlueId})`} filter={`url(#${dropShadowId})`}>
          <rect x="128" y="106" width="12" height="36" rx="6" />
          <rect x="136" y="114" width="12" height="10" rx="4" />
          <rect x="260" y="106" width="12" height="36" rx="6" />
          <rect x="252" y="114" width="12" height="10" rx="4" />

          <path d="M 150 116 L 150 100 A 15 15 0 0 1 180 100 L 180 116 A 26 26 0 0 0 150 116 Z" />
          <path d="M 220 116 L 220 100 A 15 15 0 0 1 250 100 L 250 116 A 26 26 0 0 0 220 116 Z" />

          <path d="M 146 154 L 146 140 A 21 21 0 0 1 188 140 L 188 158 A 35 35 0 0 0 165 182 L 154 182 Z" />
          <path d="M 212 158 L 212 140 A 21 21 0 0 1 254 140 L 254 154 L 246 182 L 235 182 A 35 35 0 0 0 212 158 Z" />

          <circle cx="200" cy="186" r="26" />

          <path d="M 118 164 C 118 152, 134 152, 136 164 L 140 189 L 165 189 A 34 34 0 0 0 235 189 L 260 189 L 264 164 C 266 152, 282 152, 282 164 L 280 198 C 278 222, 250 232, 200 232 C 150 232, 122 222, 120 198 Z" />

          <rect x="136" y="240" width="128" height="36" rx="12" />
          <rect x="116" y="252" width="24" height="12" />
          <rect x="260" y="252" width="24" height="12" />

          <path
            fillRule="evenodd"
            d="M 106 184 C 122 184, 130 216, 126 258 C 122 296, 110 318, 98 318 C 84 318, 76 294, 80 254 C 84 212, 94 184, 106 184 Z M 105 198 C 98 198, 92 220, 89 254 C 86 286, 91 304, 98 304 C 105 304, 112 286, 115 256 C 118 222, 113 198, 105 198 Z"
          />
          <path
            fillRule="evenodd"
            d="M 294 184 C 306 184, 316 212, 320 254 C 324 294, 316 318, 302 318 C 290 318, 278 296, 274 258 C 270 216, 278 184, 294 184 Z M 295 198 C 287 198, 282 222, 285 256 C 288 286, 295 304, 302 304 C 309 304, 314 286, 311 254 C 308 220, 302 198, 295 198 Z"
          />
        </g>
      </svg>
    </>
  );
};
