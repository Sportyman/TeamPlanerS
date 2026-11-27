import React from 'react';
import { Link } from 'react-router-dom';

interface BrandHeaderLinkProps {
  subtitle?: string;
  onBeforeNavigate?: () => void;
}

export const BrandHeaderLink: React.FC<BrandHeaderLinkProps> = ({ subtitle, onBeforeNavigate }) => (
  <Link
    to="/"
    onClick={onBeforeNavigate}
    aria-label="חזרה לדף הבית"
    className="min-h-[44px] inline-flex items-center gap-2.5 px-1.5 rounded-xl hover:bg-sky-50/80 transition-colors min-w-0 shrink-0"
  >
    <img
      src="/assets/etgarim-logo.png"
      alt="אתגרים"
      className="w-8 h-8 object-contain shrink-0 select-none"
    />
    <span className="flex flex-col text-right leading-tight min-w-0">
      <span className="font-extrabold text-base text-slate-900 whitespace-nowrap">אתגרים</span>
      {subtitle && (
        <span className="text-[11px] font-semibold text-slate-500 truncate max-w-[140px]">
          {subtitle}
        </span>
      )}
    </span>
  </Link>
);
