import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';

export const TempAtlasButton: React.FC = () => {
  const { pathname } = useLocation();
  const isActive = pathname === '/app/temp-atlas';

  return (
    <Link
      to="/app/temp-atlas"
      data-screenshot-ignore="true"
      title="מפת כל העמודים (זמני)"
      aria-label="מפת כל העמודים"
      className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap ${
        isActive
          ? 'border-brand-400 bg-brand-600 text-white'
          : 'border-violet-200 bg-violet-50/90 hover:bg-violet-100 text-violet-800'
      }`}
    >
      <LayoutGrid size={15} />
      <span className="hidden md:inline">כל העמודים</span>
    </Link>
  );
};
