import React, { useLayoutEffect, useRef, useState } from 'react';
import { useButtonTooltip } from '../../hooks/useButtonTooltip';
import { computeTooltipCoords, TooltipCoords } from '../../services/ui/buttonTooltipResolver';

export const ButtonTooltipOverlay: React.FC = () => {
  const active = useButtonTooltip();
  const boxRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  useLayoutEffect(() => {
    if (!active || !boxRef.current) {
      setCoords(null);
      return;
    }
    const { width, height } = boxRef.current.getBoundingClientRect();
    setCoords(
      computeTooltipCoords(
        active.rect,
        width,
        height,
        window.innerWidth,
        window.innerHeight
      )
    );
  }, [active]);

  if (!active) return null;

  const isTop = !coords || coords.placement === 'top';
  const topPx = coords ? coords.top : active.rect.top - 8;
  const leftPx = coords ? coords.left : active.rect.left + active.rect.width / 2;

  return (
    <div
      ref={boxRef}
      role="tooltip"
      dir="rtl"
      style={{ top: `${topPx}px`, left: `${leftPx}px` }}
      className={`fixed z-[10000] pointer-events-none max-w-[260px] px-2.5 py-1.5 rounded-lg bg-slate-900/95 text-white text-xs font-semibold leading-snug text-center shadow-xl border border-slate-700/80 transition-opacity duration-100 print:hidden -translate-x-1/2 ${
        isTop ? '-translate-y-full' : ''
      } ${coords ? 'opacity-100' : 'opacity-0'}`}
    >
      <span>{active.text}</span>
      {coords && (
        <span
          aria-hidden="true"
          style={{ left: `${coords.arrowLeftPx}px` }}
          className={`absolute w-2 h-2 -translate-x-1/2 rotate-45 bg-slate-900/95 border-slate-700/80 ${
            isTop ? '-bottom-1 border-r border-b' : '-top-1 border-l border-t'
          }`}
        />
      )}
    </div>
  );
};
