import { useEffect, useRef, useState } from 'react';
import { resolveButtonTooltip } from '../services/ui/buttonTooltipResolver';

export interface ActiveButtonTooltip {
  element: HTMLElement;
  text: string;
  rect: DOMRect;
}

const SHOW_DELAY_MS = 150;

export const useButtonTooltip = (): ActiveButtonTooltip | null => {
  const [active, setActive] = useState<ActiveButtonTooltip | null>(null);
  const timerRef = useRef<number | null>(null);
  const currentElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const hide = () => {
      clearTimer();
      currentElRef.current = null;
      setActive((prev) => (prev ? null : prev));
    };

    const showFor = (element: HTMLElement, text: string, immediate: boolean) => {
      clearTimer();
      currentElRef.current = element;
      const commit = () => {
        if (!element.isConnected) return hide();
        setActive({ element, text, rect: element.getBoundingClientRect() });
      };
      if (immediate) commit();
      else timerRef.current = window.setTimeout(commit, SHOW_DELAY_MS);
    };

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const resolved = resolveButtonTooltip(e.target);
      if (!resolved) {
        hide();
        return;
      }
      if (currentElRef.current === resolved.element) return;
      showFor(resolved.element, resolved.text, Boolean(currentElRef.current));
    };

    const onPointerOut = (e: PointerEvent) => {
      const el = currentElRef.current;
      if (!el) return;
      const nextTarget = e.relatedTarget as Node | null;
      if (nextTarget && el.contains(nextTarget)) return;
      if (nextTarget && resolveButtonTooltip(nextTarget)) return;
      hide();
    };

    const onFocusIn = (e: FocusEvent) => {
      if (!(e.target instanceof HTMLElement)) return;
      if (!e.target.matches(':focus-visible')) return;
      const resolved = resolveButtonTooltip(e.target);
      if (resolved) showFor(resolved.element, resolved.text, true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide();
    };

    document.addEventListener('pointerover', onPointerOver, true);
    document.addEventListener('pointerout', onPointerOut, true);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', hide, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);

    return () => {
      clearTimer();
      document.removeEventListener('pointerover', onPointerOver, true);
      document.removeEventListener('pointerout', onPointerOut, true);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', hide, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, []);

  return active;
};
