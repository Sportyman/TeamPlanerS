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
  const steps: Array<{ id: 1 | 2 | 3; label: string; icon: React.ReactNode; disabled: boolean }> = [
    { id: 1, label: 'נוכחות וסקר', icon: <Users size={16} />, disabled: false },
    { id: 2, label: 'ציוד', icon: <Ship size={16} />, disabled: isStep2Disabled },
    { id: 3, label: 'לוח שיבוץ', icon: <LayoutGrid size={16} />, disabled: isStep3Disabled },
  ];

  return (
    <div
      className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs"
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
            onClick={() => onStepClick(s.id)}
            className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              active
                ? 'bg-brand-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed'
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
