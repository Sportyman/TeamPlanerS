import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WheelchairLaunchLayers } from './WheelchairLaunchLayers';
import { draw3DSurfWave, getChairBowY, resizeWakeCanvas, WakeViewportMetrics } from '../../services/splash/wakeCanvasRenderer';

interface WheelchairWakeSplashButtonProps {
  onLaunchStart?: () => void;
  onLaunchComplete: () => void;
}

export const WheelchairWakeSplashButton: React.FC<WheelchairWakeSplashButtonProps> = ({
  onLaunchStart,
  onLaunchComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const bgRef = useRef<SVGSVGElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  const charRef = useRef<SVGSVGElement>(null);

  const [isSmooth, setIsSmooth] = useState(true);
  const [isLaunched, setIsLaunched] = useState(false);

  const stateRef = useRef({
    startY: 0,
    isDragging: false,
    isLaunched: false,
    completed: false,
    dragProgress: 0,
    launchProgress: 0,
    time: 0,
    viewport: { width: window.innerWidth, height: window.innerHeight } as WakeViewportMetrics,
  });

  const clearLayerInlineStyles = useCallback(() => {
    [bgRef.current, ringRef.current, charRef.current].forEach((el) => {
      if (el) { el.style.transform = ''; el.style.opacity = ''; }
    });
  }, []);

  const resetAll = useCallback(() => {
    const s = stateRef.current;
    s.isLaunched = false; s.isDragging = false; s.completed = false; s.dragProgress = 0; s.launchProgress = 0;
    clearLayerInlineStyles();
    setIsSmooth(true);
    setIsLaunched(false);
    canvasRef.current?.getContext('2d')?.clearRect(0, 0, s.viewport.width, s.viewport.height);
  }, [clearLayerInlineStyles]);

  const launch = useCallback(() => {
    const s = stateRef.current;
    if (s.isLaunched) return;
    s.isLaunched = true;
    s.isDragging = false;
    clearLayerInlineStyles();
    setIsSmooth(true);
    setIsLaunched(true);
    onLaunchStart?.();
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      s.completed = true;
      onLaunchComplete();
    }
  }, [clearLayerInlineStyles, onLaunchStart, onLaunchComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const handleResize = () => { stateRef.current.viewport = resizeWakeCanvas(canvas); };
    handleResize();
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastTs = performance.now();
    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      const s = stateRef.current;
      s.time += dt;

      if (s.isLaunched) {
        s.launchProgress = Math.min(s.launchProgress + dt / 0.7, 1);
        if (s.launchProgress >= 1 && !s.completed) {
          s.completed = true;
          onLaunchComplete();
        }
      } else if (!s.isDragging) {
        s.launchProgress = Math.max(s.launchProgress - dt * 3, 0);
      }

      const activeProgress = s.isLaunched ? s.launchProgress : s.dragProgress;
      ctx.clearRect(0, 0, s.viewport.width, s.viewport.height);
      if (activeProgress > 0.005 && btnRef.current) {
        const bowY = getChairBowY(btnRef.current, s.viewport.height, activeProgress);
        draw3DSurfWave(ctx, bowY, activeProgress, 'left', s.viewport, s.time);
        draw3DSurfWave(ctx, bowY, activeProgress, 'right', s.viewport, s.time);
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      resetAll();
    };
  }, [onLaunchComplete, resetAll]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = stateRef.current;
    if (s.isLaunched) return;
    s.isDragging = true;
    s.startY = e.clientY;
    setIsSmooth(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = stateRef.current;
    if (!s.isDragging || s.isLaunched) return;
    const deltaY = s.startY - e.clientY;
    if (deltaY > 0) {
      const p = Math.min(deltaY / 130, 1);
      s.dragProgress = p;
      if (charRef.current) charRef.current.style.transform = `translateY(${-deltaY * 1.3}px)`;
      if (bgRef.current) { bgRef.current.style.transform = `scale(${1 + p * 0.2})`; bgRef.current.style.opacity = String(1 - p * 0.85); }
      if (ringRef.current) { ringRef.current.style.transform = `scale(${1 + p * 0.3})`; ringRef.current.style.opacity = String(1 - p * 0.9); }
    } else {
      s.dragProgress = 0;
      clearLayerInlineStyles();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = stateRef.current;
    if (!s.isDragging) return;
    s.isDragging = false;
    const deltaY = s.startY - e.clientY;
    if (deltaY > 55 || Math.abs(deltaY) < 6) launch();
    else resetAll();
  };

  return (
    <>
      <canvas ref={canvasRef} id="wakeCanvas" aria-hidden="true" />
      <button
        ref={btnRef}
        id="launchBtn"
        type="button"
        aria-label="החלק למעלה או לחץ לכניסה למערכת"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={resetAll}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launch(); } }}
        className={`wheelchair-launch-btn ${isLaunched ? 'is-launched' : ''}`}
      >
        <WheelchairLaunchLayers
          bgRef={bgRef}
          ringRef={ringRef}
          characterRef={charRef}
          smoothClass={isSmooth ? 'smooth' : ''}
        />
      </button>
    </>
  );
};
