import React, { useEffect, useRef } from 'react';
import {
  createWakeState,
  renderWakeFrame,
  resetWakeState,
  spawnVolumetricSurf,
} from './wakeRenderer';

export interface WakeFrameMetrics {
  progress: number;
  bowY: number;
  chairHalfWidth: number;
  expandProgress: number;
  wakeTime: number;
  width: number;
  height: number;
}

interface WheelchairLaunchButtonProps {
  onLaunchComplete: () => void;
  onWakeFrame?: (metrics: WakeFrameMetrics) => void;
  resetSignal?: number;
}

export const WheelchairLaunchButton: React.FC<WheelchairLaunchButtonProps> = ({
  onLaunchComplete,
  onWakeFrame,
  resetSignal = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const bgRef = useRef<SVGSVGElement | null>(null);
  const ringRef = useRef<SVGSVGElement | null>(null);
  const charRef = useRef<SVGSVGElement | null>(null);

  const onCompleteRef = useRef(onLaunchComplete);
  onCompleteRef.current = onLaunchComplete;
  const onWakeFrameRef = useRef(onWakeFrame);
  onWakeFrameRef.current = onWakeFrame;

  const animRef = useRef({
    mode: 'idle' as 'idle' | 'dragging' | 'launching' | 'returning',
    progress: 0,
    startY: 0,
    completed: false,
    wake: createWakeState(),
  });

  useEffect(() => {
    const s = animRef.current;
    s.mode = 'idle';
    s.progress = 0;
    s.completed = false;
    resetWakeState(s.wake);
    onWakeFrameRef.current?.({
      progress: 0,
      bowY: window.innerHeight,
      chairHalfWidth: 21,
      expandProgress: 0,
      wakeTime: 0,
      width: window.innerWidth,
      height: window.innerHeight,
    });
  }, [resetSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const s = animRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;

      if (s.mode === 'launching') {
        s.progress = Math.min(1, s.progress + dt * 1.25);
      } else if (s.mode === 'returning') {
        s.progress = Math.max(0, s.progress - dt * 3.8);
        if (s.progress === 0) {
          s.mode = 'idle';
          resetWakeState(s.wake);
        }
      }

      const ease = 1 - Math.pow(1 - s.progress, 2.4);
      const travelY = -ease * (h * 1.22);

      const wrapperRect = wrapperRef.current?.getBoundingClientRect();
      const baseTop = wrapperRect ? wrapperRect.top : h * 0.82;
      const btnSize = wrapperRect ? wrapperRect.width : 68;
      const chairHalfWidth = btnSize * 0.3;
      const startChairFrontY = baseTop + btnSize * 0.24;
      const bowY = startChairFrontY + travelY;

      // Vanish ring, glass disc, and contact shadow completely by the exact moment the chair reaches the metrics
      const metricsEl = document.querySelector('[data-splash-metrics]');
      const metricsBottomY = metricsEl ? metricsEl.getBoundingClientRect().bottom : h * 0.62;
      const fadeDistance = Math.max(36, startChairFrontY - metricsBottomY);
      const vanishRatio = Math.min(1, Math.max(0, (startChairFrontY - bowY) / fadeDistance));

      const bgScale = 1 + vanishRatio * 0.16;
      const bgOpacity = vanishRatio >= 0.98 ? 0 : Math.pow(1 - vanishRatio, 1.45);
      const ringScale = 1 + vanishRatio * 0.22;
      const ringOpacity = vanishRatio >= 0.98 ? 0 : Math.pow(1 - vanishRatio, 1.65);

      if (shadowRef.current) {
        shadowRef.current.style.opacity = String(bgOpacity);
        shadowRef.current.style.transform = `translateX(-50%) scale(${1 - vanishRatio * 0.25})`;
      }
      if (bgRef.current) {
        bgRef.current.style.transform = `scale(${bgScale})`;
        bgRef.current.style.opacity = String(bgOpacity);
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `scale(${ringScale})`;
        ringRef.current.style.opacity = String(ringOpacity);
      }
      if (charRef.current) {
        charRef.current.style.transform = `translateY(${travelY}px) scale(${1 - ease * 0.04})`;
      }

      const expand = s.progress > 0.48 ? (s.progress - 0.48) / 0.52 : 0;
      const expandProgress = expand * 1.15;
      const fadeOut = s.progress > 0.78 ? Math.max(0, 1 - (s.progress - 0.78) / 0.22) : 1;

      const isActive = s.mode !== 'idle' && s.progress > 0.005;
      if (isActive && bowY > -80 && bowY < h) {
        if (s.wake.lastBowY === null || Math.abs(bowY - s.wake.lastBowY) > 10) {
          spawnVolumetricSurf(
            s.wake,
            w / 2,
            bowY,
            s.mode === 'launching' ? 1.15 : 0.8,
            chairHalfWidth
          );
          s.wake.lastBowY = bowY;
        }
      }

      renderWakeFrame(
        ctx,
        s.wake,
        dt,
        w,
        h,
        bowY,
        isActive,
        expandProgress,
        fadeOut,
        chairHalfWidth
      );

      onWakeFrameRef.current?.({
        progress: s.progress,
        bowY,
        chairHalfWidth,
        expandProgress,
        wakeTime: s.wake.time,
        width: w,
        height: h,
      });

      if (s.mode === 'launching' && s.progress >= 1 && !s.completed) {
        s.completed = true;
        onCompleteRef.current();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = animRef.current;
    if (s.mode === 'launching') return;
    s.mode = 'dragging';
    s.startY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = animRef.current;
    if (s.mode !== 'dragging') return;
    const deltaY = s.startY - e.clientY;
    s.progress = deltaY > 4 ? Math.min((deltaY - 4) / 145, 0.65) : 0;
  };

  const startLaunch = () => {
    const s = animRef.current;
    if (s.mode === 'launching') return;
    s.mode = 'launching';
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (rect) {
      spawnVolumetricSurf(
        animRef.current.wake,
        window.innerWidth / 2,
        rect.top + rect.width * 0.24,
        1.3,
        rect.width * 0.3
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = animRef.current;
    if (s.mode !== 'dragging') return;
    const deltaY = s.startY - e.clientY;
    if (deltaY > 45 || Math.abs(deltaY) < 6) {
      startLaunch();
    } else {
      s.mode = 'returning';
    }
  };

  const handlePointerCancel = () => {
    const s = animRef.current;
    if (s.mode === 'dragging') s.mode = 'returning';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startLaunch();
    }
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-screen h-screen pointer-events-none z-20"
      />
      <div
        ref={wrapperRef}
        role="button"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={handleKeyDown}
        aria-label="החלק למעלה או לחץ לפתיחה"
        className="fixed bottom-[10vh] left-1/2 -translate-x-1/2 w-[68px] h-[68px] z-30 cursor-grab active:cursor-grabbing touch-none select-none focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-400/60 rounded-full"
      >
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-[56px] h-[16px] rounded-full bg-[#07417A]/30 blur-[7px]"
        />

        <svg ref={bgRef} id="btn-bg" viewBox="0 0 400 400" className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_10px_16px_rgba(2,64,130,0.36)]">
          <defs>
            <radialGradient id="glassBg" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#eaf4ff" />
              <stop offset="90%" stopColor="#b9dcff" />
              <stop offset="100%" stopColor="#7ebeff" />
            </radialGradient>
            <linearGradient id="gloss" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle cx="200" cy="200" r="168" fill="url(#glassBg)" />
          <path d="M 60 190 A 145 145 0 0 1 340 190 C 280 225, 120 225, 60 190 Z" fill="url(#gloss)" />
          <path d="M 88 128 A 132 132 0 0 1 168 78" fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" opacity="0.85" />
        </svg>

        <svg ref={ringRef} id="btn-ring" viewBox="0 0 400 400" className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_5px_10px_rgba(2,56,115,0.34)]">
          <defs>
            <linearGradient id="ringOuter" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#53b3ff" />
              <stop offset="50%" stopColor="#0066cc" />
              <stop offset="100%" stopColor="#003d82" />
            </linearGradient>
            <linearGradient id="ringInner" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#66bdff" />
              <stop offset="100%" stopColor="#004c99" />
            </linearGradient>
          </defs>
          <circle cx="200" cy="200" r="182" fill="none" stroke="url(#ringOuter)" strokeWidth="18" />
          <circle cx="200" cy="200" r="171" fill="none" stroke="url(#ringInner)" strokeWidth="6" />
          <circle cx="200" cy="200" r="191" fill="none" stroke="#85c8ff" strokeWidth="2" opacity="0.6" />
        </svg>

        <svg ref={charRef} id="wheelchair-character" viewBox="0 0 400 400" className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_4px_7px_rgba(2,54,122,0.32)]">
          <defs>
            <linearGradient id="charBlue" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1479e6" />
              <stop offset="55%" stopColor="#0455b5" />
              <stop offset="100%" stopColor="#02367a" />
            </linearGradient>
          </defs>
          <g fill="url(#charBlue)">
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
            <path fillRule="evenodd" d="M 106 184 C 122 184, 130 216, 126 258 C 122 296, 110 318, 98 318 C 84 318, 76 294, 80 254 C 84 212, 94 184, 106 184 Z M 105 198 C 98 198, 92 220, 89 254 C 86 286, 91 304, 98 304 C 105 304, 112 286, 115 256 C 118 222, 113 198, 105 198 Z" />
            <path fillRule="evenodd" d="M 294 184 C 306 184, 316 212, 320 254 C 324 294, 316 318, 302 318 C 290 318, 278 296, 274 258 C 270 216, 278 184, 294 184 Z M 295 198 C 287 198, 282 222, 285 256 C 288 286, 295 304, 302 304 C 309 304, 314 286, 311 254 C 308 220, 302 198, 295 198 Z" />
          </g>
        </svg>
      </div>
    </>
  );
};
