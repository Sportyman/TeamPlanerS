import React, { useCallback, useEffect, useRef, useState } from 'react';
import { drawSeamlessOcean, drawVolumetricWakeSide } from '../services/splash/oceanWakeRenderer';

const createWakeState = () => ({
  width: 0,
  height: 0,
  startY: 0,
  isDragging: false,
  isLaunched: false,
  isCompleted: false,
  currentTranslateY: 0,
  velocityY: 0,
  targetProgress: 0,
  currentProgress: 0,
  time: 0,
  initialBtnCenterY: 0,
  lastFrameMs: 0,
});

const styleLayer = (el: SVGSVGElement | null, transform: string, opacity?: number) => {
  if (!el) return;
  el.style.transform = transform;
  if (opacity !== undefined) el.style.opacity = String(opacity);
};

export const useWheelchairWakeLaunch = (onComplete: () => void) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const bgRef = useRef<SVGSVGElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  const charRef = useRef<SVGSVGElement>(null);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [isLaunched, setIsLaunched] = useState(false);
  const [isSmooth, setIsSmooth] = useState(true);
  const [dragFade, setDragFade] = useState(0);
  const stateRef = useRef(createWakeState());

  const measure = useCallback(() => {
    const canvas = canvasRef.current;
    const btn = btnRef.current;
    if (!canvas || !btn) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rect = btn.getBoundingClientRect();
    stateRef.current.width = width;
    stateRef.current.height = height;
    stateRef.current.initialBtnCenterY = rect.top + rect.height / 2;
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    let rafId = 0;

    const renderFrame = (now: number) => {
      const s = stateRef.current;
      if (s.isCompleted) return;
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx || s.width === 0 || s.height === 0) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const dt = s.lastFrameMs ? Math.min(2.2, (now - s.lastFrameMs) / 16.667) : 1;
      s.lastFrameMs = now;
      s.time += 0.025 * dt;

      if (s.isLaunched) {
        s.velocityY -= 2.3 * dt;
        s.currentTranslateY += s.velocityY * dt;
        styleLayer(charRef.current, `translateY(${s.currentTranslateY}px) scale(0.95)`);
        s.targetProgress = Math.min(1.5, Math.abs(s.currentTranslateY) / (s.initialBtnCenterY + 140));
      } else if (!s.isDragging) {
        s.currentTranslateY += (0 - s.currentTranslateY) * Math.min(1, 0.16 * dt);
        s.targetProgress = Math.max(0, Math.abs(s.currentTranslateY) / (s.height * 0.72));
        if (Math.abs(s.currentTranslateY) > 0.2) {
          styleLayer(charRef.current, `translateY(${s.currentTranslateY}px)`);
        }
      }

      s.currentProgress += (s.targetProgress - s.currentProgress) * Math.min(1, 0.16 * dt);
      ctx.clearRect(0, 0, s.width, s.height);

      if (s.currentProgress < 0.004 && !s.isLaunched) {
        drawSeamlessOcean(ctx, s.width, s.height, s.time);
      } else {
        const bowY = s.initialBtnCenterY + s.currentTranslateY - 24;
        const extraSpread =
          bowY < 0 ? Math.pow(Math.abs(bowY) / (s.height * 0.45), 1.45) * s.width * 0.65 : 0;

        drawVolumetricWakeSide(ctx, -1, s.width, s.height, bowY, extraSpread, s.time);
        drawVolumetricWakeSide(ctx, 1, s.width, s.height, bowY, extraSpread, s.time);

        if (s.isLaunched && extraSpread > s.width * 0.62) {
          s.isCompleted = true;
          window.dispatchEvent(new CustomEvent('wheelchairSplashComplete'));
          onCompleteRef.current();
          return;
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  const launch = useCallback(() => {
    const s = stateRef.current;
    if (s.isLaunched) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      s.isLaunched = true;
      s.isCompleted = true;
      setIsLaunched(true);
      setDragFade(1);
      window.setTimeout(() => onCompleteRef.current(), 120);
      return;
    }

    measure();
    s.isLaunched = true;
    s.isDragging = false;
    s.velocityY = -11;
    setIsLaunched(true);
    setDragFade(1);
    setIsSmooth(true);
    styleLayer(bgRef.current, 'scale(1.38)', 0);
    styleLayer(ringRef.current, 'scale(1.38)', 0);
  }, [measure]);

  const snapBack = useCallback(() => {
    stateRef.current.isDragging = false;
    stateRef.current.targetProgress = 0;
    setDragFade(0);
    setIsSmooth(true);
    styleLayer(bgRef.current, '', 1);
    styleLayer(ringRef.current, '', 1);
    styleLayer(charRef.current, '');
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (stateRef.current.isLaunched) return;
    measure();
    stateRef.current.isDragging = true;
    stateRef.current.startY = e.clientY;
    setIsSmooth(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = stateRef.current;
    if (!s.isDragging || s.isLaunched) return;
    const deltaY = s.startY - e.clientY;
    if (deltaY > 0) {
      s.currentTranslateY = -deltaY * 1.25;
      const dragRatio = Math.min(deltaY / 120, 1);
      setDragFade(dragRatio);
      styleLayer(charRef.current, `translateY(${s.currentTranslateY}px)`);
      styleLayer(bgRef.current, `scale(${1 + dragRatio * 0.2})`, 1 - dragRatio * 0.85);
      styleLayer(ringRef.current, `scale(${1 + dragRatio * 0.3})`, 1 - dragRatio * 0.9);
      s.targetProgress = Math.min(0.85, Math.abs(s.currentTranslateY) / (s.height * 0.72));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = stateRef.current;
    if (!s.isDragging) return;
    s.isDragging = false;
    const deltaY = s.startY - e.clientY;
    if (deltaY > 45 || Math.abs(deltaY) < 6) launch();
    else snapBack();
  };

  return {
    canvasRef, btnRef, bgRef, ringRef, charRef,
    isLaunched, isSmooth, dragFade,
    launch, snapBack, handlePointerDown, handlePointerMove, handlePointerUp,
  };
};
