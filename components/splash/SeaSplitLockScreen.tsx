import React from 'react';
import { StitchSeaBackdrop } from './StitchSeaBackdrop';
import { SeaThumbSlider } from './SeaThumbSlider';
import { MarinaWeatherCard } from '../weather/MarinaWeatherCard';

interface SeaSplitLockScreenProps {
  isSplitting: boolean;
  onUnlock: () => void;
}

const SplashContent: React.FC<{ onUnlock: () => void; interactive: boolean }> = ({ onUnlock, interactive }) => (
  <div className="relative w-full h-full bg-[#FAFCFF] flex flex-col justify-between overflow-hidden px-5 pt-10 pb-8 safe-area-top safe-area-bottom">
    <StitchSeaBackdrop />

    <div className="relative z-10 flex-1 flex flex-col items-center justify-center max-w-md w-full mx-auto gap-5">
      <div className="w-[220px] h-[220px] sm:w-[260px] sm:h-[260px] flex items-center justify-center animate-sail">
        <img
          src="/assets/etgarim-logo.png"
          alt="עמותת אתגרים"
          className="w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(14,165,233,0.16)] select-none pointer-events-none"
        />
      </div>

      <MarinaWeatherCard variant="splash" />
    </div>

    <div className="relative z-10 pt-2">
      <SeaThumbSlider onUnlock={onUnlock} disabled={!interactive} />
    </div>
  </div>
);

export const SeaSplitLockScreen: React.FC<SeaSplitLockScreenProps> = ({ isSplitting, onUnlock }) => {
  return (
    <div
      className={`fixed inset-0 z-[90] overflow-hidden ${isSplitting ? 'pointer-events-none' : ''}`}
      role="region"
      aria-label="מסך פתיחה"
    >
      {/* Left parting sea panel */}
      <div
        className="absolute inset-0 transition-[transform,opacity] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
        style={{
          clipPath: 'inset(0 50% 0 0)',
          transform: isSplitting ? 'translateX(-105%)' : 'translateX(0)',
          opacity: isSplitting ? 0.15 : 1,
        }}
      >
        <SplashContent onUnlock={onUnlock} interactive={!isSplitting} />
      </div>

      {/* Right parting sea panel */}
      <div
        className="absolute inset-0 transition-[transform,opacity] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
        style={{
          clipPath: 'inset(0 0 0 50%)',
          transform: isSplitting ? 'translateX(105%)' : 'translateX(0)',
          opacity: isSplitting ? 0.15 : 1,
        }}
      >
        <SplashContent onUnlock={onUnlock} interactive={!isSplitting} />
      </div>
    </div>
  );
};
