import React, { useCallback, useRef } from 'react';
import { RefreshCw } from 'lucide-react';
import { StitchSeaBackdrop } from './StitchSeaBackdrop';
import { WakeFrameMetrics, WheelchairLaunchButton } from './WheelchairLaunchButton';
import { buildWakeSplitClipPaths } from './wakeSplitClip';
import { MarinaWeatherCard } from '../weather/MarinaWeatherCard';
import { useMarinaWeather } from '../../hooks/useMarinaWeather';

interface SeaSplitLockScreenProps {
  onUnlock: () => void;
  resetSignal?: number;
}

interface SplashContentPanelProps {
  isPrimary?: boolean;
  weatherState: ReturnType<typeof useMarinaWeather>;
}

const SplashContentPanel: React.FC<SplashContentPanelProps> = ({
  isPrimary = false,
  weatherState,
}) => (
  <div className="relative w-full h-full bg-[#FAFCFF] flex flex-col overflow-hidden safe-area-top safe-area-bottom">
    <StitchSeaBackdrop />

    <div className="absolute top-4 left-4 z-20 safe-area-top">
      <button
        type="button"
        onClick={weatherState.refresh}
        disabled={weatherState.isLoading}
        aria-label="רענן תחזית"
        title="רענן תחזית"
        className="min-h-[44px] min-w-[44px] rounded-xl tile-3d text-slate-600 hover:text-brand-700 flex items-center justify-center"
      >
        <RefreshCw
          size={17}
          className={weatherState.isLoading ? 'animate-spin text-brand-600' : ''}
        />
      </button>
    </div>

    <div className="relative z-10 flex-1 min-h-0 w-full overflow-y-auto flex items-center justify-center px-5 pt-4 sm:pt-8 pb-2">
      <div className="w-full max-w-md md:max-w-5xl mx-auto flex flex-col md:grid md:grid-cols-[auto_minmax(0,440px)] items-center justify-center gap-3.5 sm:gap-5 md:gap-10 lg:gap-14">
        <div className="w-[clamp(108px,22dvh,220px)] h-[clamp(108px,22dvh,220px)] md:w-[clamp(140px,30dvh,260px)] md:h-[clamp(140px,30dvh,260px)] flex items-center justify-center animate-sail shrink-0">
          <img
            src="/assets/etgarim-logo.png"
            alt="עמותת אתגרים"
            className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(14,165,233,0.2)] select-none pointer-events-none"
          />
        </div>

        <div data-splash-metrics={isPrimary ? 'true' : undefined} className="w-full min-w-0">
          <MarinaWeatherCard variant="splash" hideHeaderRefresh weatherState={weatherState} />
        </div>
      </div>
    </div>

    {/* Reserved vertical bottom space so WheelchairLaunchButton sits cleanly below content on desktop & zoom */}
    <div aria-hidden="true" className="shrink-0 h-[calc(10vh+92px)] w-full pointer-events-none" />
  </div>
);

export const SeaSplitLockScreen: React.FC<SeaSplitLockScreenProps> = ({
  onUnlock,
  resetSignal = 0,
}) => {
  const fullPanelRef = useRef<HTMLDivElement | null>(null);
  const rightWingRef = useRef<HTMLDivElement | null>(null);
  const weatherState = useMarinaWeather(true);

  const handleWakeFrame = useCallback((metrics: WakeFrameMetrics) => {
    const clip = buildWakeSplitClipPaths(
      metrics.progress,
      metrics.bowY,
      metrics.chairHalfWidth,
      metrics.expandProgress,
      metrics.width,
      metrics.height,
      metrics.wakeTime
    );

    const fadeOpacity =
      metrics.progress > 0.85 ? Math.max(0, 1 - (metrics.progress - 0.85) / 0.13) : 1;

    if (!clip.isSplit) {
      if (fullPanelRef.current) {
        fullPanelRef.current.style.clipPath = 'none';
        fullPanelRef.current.style.opacity = '1';
      }
      if (rightWingRef.current) {
        rightWingRef.current.style.display = 'none';
        rightWingRef.current.style.clipPath = 'none';
        rightWingRef.current.style.opacity = '1';
      }
      return;
    }

    if (!clip.isTopBreached) {
      if (fullPanelRef.current) {
        fullPanelRef.current.style.clipPath = clip.fullClipPath;
        fullPanelRef.current.style.opacity = String(fadeOpacity);
      }
      if (rightWingRef.current) {
        rightWingRef.current.style.display = 'none';
      }
      return;
    }

    if (fullPanelRef.current) {
      fullPanelRef.current.style.clipPath = clip.leftClipPath;
      fullPanelRef.current.style.opacity = String(fadeOpacity);
    }
    if (rightWingRef.current) {
      rightWingRef.current.style.display = 'block';
      rightWingRef.current.style.clipPath = clip.rightClipPath;
      rightWingRef.current.style.opacity = String(fadeOpacity);
    }
  }, []);

  return (
    <div
      className="fixed inset-0 z-[90] overflow-hidden"
      role="region"
      aria-label="מסך פתיחה"
    >
      <div
        ref={fullPanelRef}
        className="absolute inset-0 z-10 will-change-[clip-path,opacity]"
      >
        <SplashContentPanel isPrimary weatherState={weatherState} />
      </div>

      <div
        ref={rightWingRef}
        aria-hidden="true"
        style={{ display: 'none' }}
        className="absolute inset-0 z-10 pointer-events-none will-change-[clip-path,opacity]"
      >
        <SplashContentPanel weatherState={weatherState} />
      </div>

      <WheelchairLaunchButton
        onLaunchComplete={onUnlock}
        onWakeFrame={handleWakeFrame}
        resetSignal={resetSignal}
      />
    </div>
  );
};
