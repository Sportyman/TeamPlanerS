import React from 'react';
import { LayoutGrid, Ship, Users } from 'lucide-react';

interface StepIndicatorProps {
  currentStep: 1 | 2 | 3;
  onStepClick: (step: 1 | 2 | 3) => void;
  isStep2Disabled: boolean;
  isStep3Disabled: boolean;
}

export const StepIndicator: React.FC<StepIndicatorProps> = ({
  currentStep,
  onStepClick,
  isStep2Disabled,
  isStep3Disabled,
}) => {
  const steps: Array<{ id: 1 | 2 | 3; label: string; icon: React.ReactNode; disabled: boolean; tooltip: string }> = [
    { id: 1, label: 'נוכחות וסקר', icon: <Users size={16} />, disabled: false, tooltip: 'שלב 1: סימון משתתפים נוכחים וסנכרון מסקר הוואטסאפ' },
    { id: 2, label: 'ציוד', icon: <Ship size={16} />, disabled: isStep2Disabled, tooltip: isStep2Disabled ? 'סמן תחילה לפחות משתתף אחד נוכח כדי לבחור ציוד' : 'שלב 2: בחירת כמות כלי השיט והציוד הזמין לאימון' },
    { id: 3, label: 'לוח שיבוץ', icon: <LayoutGrid size={16} />, disabled: isStep3Disabled, tooltip: isStep3Disabled ? 'בצע תחילה שיבוץ בשלב הציוד כדי לצפות בלוח' : 'שלב 3: צפייה, גרירה, שיתוף והדפסה של השיבוצים' },
  ];

  return (
    <div
      className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl surface-3d"
      role="tablist"
      aria-label="שלבי הפעילות"
    >
      {steps.map((s) => {
        const active = currentStep === s.id;
        return (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={s.disabled}
            data-tooltip={s.tooltip}
            onClick={() => onStepClick(s.id)}
            className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
              active
                ? 'btn-3d-primary text-white'
                : 'text-slate-600 hover:bg-sky-50/70 disabled:opacity-40 disabled:cursor-not-allowed'
            }`}
          >
            {s.icon}
            <span>{s.label}</span>
          </button>
        );
      })}
    </div>
  );
};
