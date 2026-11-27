import React, { useRef, useState } from 'react';
import { ChevronUp, Waves } from 'lucide-react';

interface SeaThumbSliderProps {
  onUnlock: () => void;
  disabled?: boolean;
}

const MAX_LIFT_PX = 76;
const TRIGGER_LIFT_PX = 48;

export const SeaThumbSlider: React.FC<SeaThumbSliderProps> = ({ onUnlock, disabled = false }) => {
  const startYRef = useRef<number | null>(null);
  const movedRef = useRef(false);
  const [liftPx, setLiftPx] = useState(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startYRef.current = e.clientY;
    movedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (startYRef.current === null || disabled) return;
    const dy = startYRef.current - e.clientY;
    if (Math.abs(dy) > 6) movedRef.current = true;
    const clamped = Math.max(0, Math.min(MAX_LIFT_PX, dy));
    setLiftPx(clamped);
    if (clamped >= TRIGGER_LIFT_PX) {
      startYRef.current = null;
      setLiftPx(MAX_LIFT_PX);
      onUnlock();
    }
  };

  const handlePointerUp = () => {
    if (startYRef.current === null) return;
    const wasTap = !movedRef.current || liftPx < 10;
    startYRef.current = null;
    if (wasTap && !disabled) {
      onUnlock();
      return;
    }
    setLiftPx(0);
  };

  const progress = Math.min(1, liftPx / TRIGGER_LIFT_PX);

  return (
    <div className="flex flex-col items-center gap-2.5 select-none">
      <div className="relative flex flex-col items-center justify-end h-32 w-24">
        <div
          className="absolute inset-x-4 top-0 bottom-3 rounded-full bg-white/60 border border-sky-200/80 backdrop-blur-sm flex flex-col items-center pt-2.5 transition-opacity"
          style={{ opacity: 0.9 - progress * 0.35 }}
        >
          <ChevronUp size={18} className="text-sky-600" />
          <ChevronUp size={16} className="text-sky-400 -mt-2" />
        </div>

        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            startYRef.current = null;
            setLiftPx(0);
          }}
          disabled={disabled}
          aria-label="החלק למעלה או לחץ לפתיחת האפליקציה"
          style={{
            transform: `translateY(${-liftPx}px)`,
            touchAction: 'none',
          }}
          className="relative z-10 w-16 h-16 rounded-full bg-gradient-to-b from-sky-500 to-brand-700 text-white shadow-[0_14px_28px_-8px_rgba(2,132,199,0.55)] border-2 border-white flex items-center justify-center cursor-grab active:cursor-grabbing active:scale-95 transition-transform duration-150 focus:outline-none focus:ring-4 focus:ring-sky-300"
        >
          <Waves size={26} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => !disabled && onUnlock()}
        className="min-h-[44px] px-5 rounded-2xl text-sm font-bold text-slate-700 hover:text-brand-800 transition-colors whitespace-nowrap"
      >
        החלק למעלה או לחץ לפתיחה
      </button>
    </div>
  );
};
