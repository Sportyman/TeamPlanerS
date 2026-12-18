import React, { useCallback, useEffect, useRef, useState } from 'react';

interface UseLongPressMenuOptions {
  onShortPress: () => void;
  delayMs?: number;
}

const MOVE_CANCEL_PX = 10;

export const useLongPressMenu = ({ onShortPress, delayMs = 450 }: UseLongPressMenuOptions) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPointRef.current = null;
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearTimer();
    longPressFiredRef.current = false;
    startPointRef.current = { x: e.clientX, y: e.clientY };
    timerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      timerRef.current = null;
      setIsOpen(true);
    }, delayMs);
  }, [clearTimer, delayMs]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!startPointRef.current || timerRef.current === null) return;
    const dx = Math.abs(e.clientX - startPointRef.current.x);
    const dy = Math.abs(e.clientY - startPointRef.current.y);
    if (dx > MOVE_CANCEL_PX || dy > MOVE_CANCEL_PX) clearTimer();
  }, [clearTimer]);

  const onClick = useCallback((e: React.MouseEvent) => {
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      e.preventDefault();
      return;
    }
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    onShortPress();
  }, [isOpen, onShortPress]);

  const onContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    clearTimer();
    setIsOpen(true);
  }, [clearTimer]);

  const closeMenu = useCallback(() => setIsOpen(false), []);

  return {
    isOpen,
    closeMenu,
    containerRef,
    triggerProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: clearTimer,
      onPointerCancel: clearTimer,
      onPointerLeave: clearTimer,
      onClick,
      onContextMenu,
    },
  };
};
