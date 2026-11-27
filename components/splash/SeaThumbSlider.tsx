import React, { useRef, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { WheelchairTopDownSvg } from './WheelchairTopDownSvg';

interface SeaThumbSliderProps {
  onUnlock: () => void;
  onDragProgress?: (progress: number) => void;
  isDriving?: boolean;
  disabled?: boolean;
}

const MAX_LIFT_PX = 84;
const TRIGGER_LIFT_PX = 46;

export const SeaThumbSlider: React.FC<SeaThumbSliderProps> = ({
  onUnlock,
  onDragProgress,
  isDriving = false,
  disabled = false,
}) => {
  const startYRef = useRef<number | null>(null);
  const movedRef = useRef(false);
  const [liftPx, setLiftPx] = useState(0);

  const updateProgress = (px: number) => {
    setLiftPx(px);
    onDragProgress?.(Math.min(1, Math.max(0, px / TRIGGER_LIFT_PX)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || isDriving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startYRef.current = e.clientY;
    movedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (startYRef.current === null || disabled || isDriving) return;
    const dy = startYRef.current - e.clientY;
    if (Math.abs(dy) > 6) movedRef.current = true;
    const clamped = Math.max(0, Math.min(MAX_LIFT_PX, dy));
    updateProgress(clamped);
    if (clamped >= TRIGGER_LIFT_PX) {
      startYRef.current = null;
      onDragProgress?.(1);
      onUnlock();
    }
  };

  const handlePointerUp = () => {
    if (startYRef.current === null) return;
    const wasTap = !movedRef.current || liftPx < 10;
    startYRef.current = null;
    if (wasTap && !disabled && !isDriving) {
      onDragProgress?.(1);
      onUnlock();
      return;
    }
    updateProgress(0);
  };

  const progress = isDriving ? 1 : Math.min(1, liftPx / TRIGGER_LIFT_PX);

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <div className="relative flex flex-col items-center justify-end h-36 w-28">
        <div
          className="absolute inset-x-5 top-0 bottom-4 rounded-full bg-white/55 border border-sky-200/90 backdrop-blur-sm flex flex-col items-center pt-2.5 transition-opacity duration-200"
          style={{ opacity: isDriving ? 0 : 0.92 - progress * 0.45 }}
        >
          <ChevronUp size={18} className="text-sky-600" />
          <ChevronUp size={16} className="text-sky-400 -mt-2" />
        </div>

        {/* Overhead Wheelchair facing upward + dynamic bow wake */}
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            startYRef.current = null;
            updateProgress(0);
          }}
          disabled={disabled}
          aria-label="החלק למעלה או לחץ לפתיחת האפליקציה"
          style={{
            transform: isDriving ? 'translateY(-78vh) scale(1.08)' : `translateY(${-liftPx}px)`,
            transition: isDriving
              ? 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
            touchAction: 'none',
          }}
          className="relative z-20 w-[72px] h-[72px] rounded-full bg-gradient-to-b from-sky-400 via-brand-600 to-brand-700 text-white shadow-[0_6px_0_#075985,0_16px_30px_-6px_rgba(2,132,199,0.58)] border-2 border-white flex items-center justify-center cursor-grab active:cursor-grabbing focus:outline-none focus:ring-4 focus:ring-sky-300"
        >
          {/* V-shaped whitewater wake trailing out behind the wheels */}
          {(liftPx > 4 || isDriving) && (
            <svg
              aria-hidden="true"
              viewBox="0 0 120 84"
              className="pointer-events-none absolute -bottom-11 left-1/2 -translate-x-1/2 w-32 h-20"
              style={{ opacity: isDriving ? 0.95 : Math.min(0.85, progress * 0.9) }}
            >
              <path d="M60 4 L12 78" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.9" />
              <path d="M60 4 L108 78" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.9" />
              <path d="M60 10 L26 80" stroke="#7DD3FC" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.85" />
              <path d="M60 10 L94 80" stroke="#7DD3FC" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.85" />
            </svg>
          )}
          <WheelchairTopDownSvg className="w-12 h-12 drop-shadow-sm" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          if (!disabled && !isDriving) {
            onDragProgress?.(1);
            onUnlock();
          }
        }}
        className={`min-h-[44px] px-5 rounded-2xl text-sm font-bold text-slate-800 hover:text-brand-800 transition-opacity duration-200 whitespace-nowrap ${
          isDriving ? 'opacity-0' : 'opacity-100'
        }`}
      >
        הסע למעלה או לחץ לפתיחה
      </button>
    </div>
  );
};
