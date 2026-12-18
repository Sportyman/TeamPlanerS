import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownAZ, Check, ChevronDown, LucideIcon, Shield, Star, TrendingUp } from 'lucide-react';
import type { SortType } from './AttendanceToolbar';

interface SortOptionItem {
  value: SortType;
  label: string;
  Icon: LucideIcon;
}

const SORT_OPTIONS: SortOptionItem[] = [
  { value: 'ATTENDANCE', label: 'תדירות', Icon: TrendingUp },
  { value: 'NAME', label: 'א-ב', Icon: ArrowDownAZ },
  { value: 'ROLE', label: 'תפקיד', Icon: Shield },
  { value: 'RANK', label: 'דירוג', Icon: Star },
];

interface AttendanceSortDropdownProps {
  sortBy: SortType;
  onSortChange: (sort: SortType) => void;
}

export const AttendanceSortDropdown: React.FC<AttendanceSortDropdownProps> = ({
  sortBy,
  onSortChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const currentOption = SORT_OPTIONS.find((opt) => opt.value === sortBy) || SORT_OPTIONS[0];
  const CurrentIcon = currentOption.Icon;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        data-tooltip="שינוי סדר המיון של רשימת המשתתפים"
        aria-label="בחר אופן מיון"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className="min-h-[38px] px-2 sm:px-3 py-1.5 bg-white border border-sky-200 hover:border-sky-400 rounded-xl flex items-center gap-1 sm:gap-2 text-slate-900 shadow-xs transition-colors whitespace-nowrap shrink-0"
      >
        <CurrentIcon size={14} className="text-brand-600 shrink-0" />
        <span className="text-xs sm:text-sm font-extrabold tracking-tight">{currentOption.label}</span>
        <ChevronDown
          size={13}
          className={`text-slate-500 shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="אפשרויות מיון"
          className="absolute right-0 top-full mt-1.5 min-w-[164px] max-w-[calc(100vw-2rem)] bg-white border border-sky-200 rounded-xl shadow-xl z-40 py-1 divide-y divide-slate-100"
        >
          {SORT_OPTIONS.map((option) => {
            const Icon = option.Icon;
            const isSelected = option.value === sortBy;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSortChange(option.value);
                  setIsOpen(false);
                }}
                className={`w-full min-h-[40px] px-3 py-2 flex items-center justify-between gap-2.5 text-right transition-colors ${
                  isSelected ? 'bg-sky-50 text-brand-800' : 'text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    size={16}
                    className={`shrink-0 ${isSelected ? 'text-brand-600' : 'text-slate-500'}`}
                  />
                  <span className="text-[13px] sm:text-sm font-extrabold whitespace-nowrap">
                    {option.label}
                  </span>
                </span>
                {isSelected && <Check size={14} className="text-brand-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
