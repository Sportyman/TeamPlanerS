import React, { useEffect, useState } from 'react';
import { StitchSeaBackdrop } from './StitchSeaBackdrop';
import { SeaThumbSlider } from './SeaThumbSlider';
import { MarinaWeatherCard } from '../weather/MarinaWeatherCard';

interface SeaSplitLockScreenProps {
  isSplitting: boolean;
  onUnlock: () => void;
}

const SplashSeaBackdropAndContent: React.FC = () => (
  <div className="relative w-full h-full bg-[#FAFCFF] flex flex-col justify-between overflow-hidden px-5 pt-10 pb-8 safe-area-top safe-area-bottom">
    <StitchSeaBackdrop />

    <div className="relative z-10 flex-1 flex flex-col items-center justify-center max-w-md w-full mx-auto gap-5 pb-24">
      <div className="w-[210px] h-[210px] sm:w-[250px] sm:h-[250px] flex items-center justify-center animate-sail">
        <img
          src="/assets/etgarim-logo.png"
          alt="עמותת אתגרים"
          className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(14,165,233,0.2)] select-none pointer-events-none"
        />
      </div>

      <MarinaWeatherCard variant="splash" />
    </div>
  </div>
);

export const SeaSplitLockScreen: React.FC<SeaSplitLockScreenProps> = ({ isSplitting, onUnlock }) => {
  const [dragProgress, setDragProgress] = useState(0);

  useEffect(() => {
    if (!isSplitting) setDragProgress(0);
  }, [isSplitting]);

  const previewSplitPx = Math.round(dragProgress * 20);
  const leftTransform = isSplitting
    ? 'translateX(-106%) rotate(-1.5deg)'
    : `translateX(${-previewSplitPx}px)`;
  const rightTransform = isSplitting
    ? 'translateX(106%) rotate(1.5deg)'
    : `translateX(${previewSplitPx}px)`;

  return (
    <div
      className={`fixed inset-0 z-[90] overflow-hidden ${isSplitting ? 'pointer-events-none' : ''}`}
      role="region"
      aria-label="מסך פתיחה"
    >
      {/* Left parting sea panel */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          clipPath: 'inset(0 50% 0 0)',
          transform: leftTransform,
          opacity: isSplitting ? 0.1 : 1,
          transition: isSplitting
            ? 'transform 660ms cubic-bezier(0.22, 1, 0.36, 1) 80ms, opacity 620ms ease 80ms'
            : 'transform 120ms ease-out',
        }}
      >
        <SplashSeaBackdropAndContent />
      </div>

      {/* Right parting sea panel */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          clipPath: 'inset(0 0 0 50%)',
          transform: rightTransform,
          opacity: isSplitting ? 0.1 : 1,
          transition: isSplitting
            ? 'transform 660ms cubic-bezier(0.22, 1, 0.36, 1) 80ms, opacity 620ms ease 80ms'
            : 'transform 120ms ease-out',
        }}
      >
        <SplashSeaBackdropAndContent />
      </div>

      {/* Center slicing sea-foam beam trailing the wheelchair */}
      {(dragProgress > 0.05 || isSplitting) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-16 flex justify-center"
          style={{
            opacity: isSplitting ? 0.95 : dragProgress * 0.65,
            transition: 'opacity 280ms ease',
          }}
        >
          <div className="w-2 h-full bg-gradient-to-t from-white via-sky-200/85 to-transparent blur-[1px]" />
        </div>
      )}

      {/* Center-bottom top-down wheelchair slider */}
      <div className="absolute inset-x-0 bottom-0 z-30 pb-6 safe-area-bottom flex justify-center pointer-events-auto">
        <SeaThumbSlider
          onUnlock={onUnlock}
          onDragProgress={setDragProgress}
          isDriving={isSplitting}
          disabled={isSplitting}
        />
      </div>
    </div>
  );
};
