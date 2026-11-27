import React from 'react';
import {
  ArrowDownAZ, ArrowUpNarrowWide, CheckSquare, Search,
  Shield, Square, TrendingUp, Undo2, UserPlus,
} from 'lucide-react';

export type SortType = 'ATTENDANCE' | 'ROLE' | 'NAME' | 'RANK';

interface AttendanceToolbarProps {
  stats: { vols: number; mems: number; skippers: number };
  presentCount: number;
  totalCount: number;
  sortBy: SortType;
  search: string;
  canUndo: boolean;
  undoLabel?: string;
  showSkipper?: boolean;
  onSortChange: (sort: SortType) => void;
  onSearchChange: (val: string) => void;
  onAddQuick: () => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onUndo: () => void;
}

export const AttendanceToolbar: React.FC<AttendanceToolbarProps> = ({
  stats, presentCount, totalCount, sortBy, search, canUndo, undoLabel, showSkipper = true,
  onSortChange, onSearchChange, onAddQuick, onSelectAll, onClearAll, onUndo,
}) => (
  <div className="flex flex-col gap-4">
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-sky-100 pb-4">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">מי הגיע היום?</h2>
          <button onClick={onAddQuick} className="min-h-[42px] tile-3d text-brand-700 px-3.5 rounded-xl flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap">
            <UserPlus size={15} /> הוספת משתתף / אורח
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs font-bold text-slate-600 tabular-nums">
          <span className="text-orange-700">מתנדבים: {stats.vols}</span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-700">חברים: {stats.mems}</span>
          {showSkipper && stats.skippers > 0 && (<><span aria-hidden="true">·</span><span className="text-blue-700">מפקדי סירה: {stats.skippers}</span></>)}
          <span aria-hidden="true">·</span>
          <span className="text-slate-900">סה״כ מסומנים: {presentCount} / {totalCount}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 shrink-0">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title={undoLabel ? `בטל: ${undoLabel}` : 'אין פעולה אחרונה לביטול'}
          className="min-h-[42px] flex items-center gap-1.5 px-3.5 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-60 border border-amber-200 disabled:border-slate-200 text-amber-900 rounded-xl transition-all font-bold text-xs sm:text-sm"
        >
          <Undo2 size={15} /> ביטול פעולה
        </button>
        <button onClick={onSelectAll} className="min-h-[42px] flex items-center gap-1.5 px-3.5 tile-3d text-slate-700 rounded-xl font-bold text-xs sm:text-sm">
          <CheckSquare size={15} /> בחר הכל
        </button>
        <button onClick={onClearAll} className="min-h-[42px] flex items-center gap-1.5 px-3.5 tile-3d text-slate-700 rounded-xl font-bold text-xs sm:text-sm">
          <Square size={15} /> נקה
        </button>
      </div>
    </div>

    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 flex-nowrap overflow-x-auto">
        <span className="shrink-0 ml-0.5">מיון:</span>
        <button onClick={() => onSortChange('ATTENDANCE')} className={`min-h-[38px] px-2.5 rounded-xl border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${sortBy === 'ATTENDANCE' ? 'bg-brand-600 border-brand-600 text-white' : 'bg-white border-sky-200 hover:bg-sky-50'}`}><TrendingUp size={12} /> תדירות</button>
        <button onClick={() => onSortChange('NAME')} className={`min-h-[38px] px-2.5 rounded-xl border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${sortBy === 'NAME' ? 'bg-brand-600 border-brand-600 text-white' : 'bg-white border-sky-200 hover:bg-sky-50'}`}><ArrowDownAZ size={12} /> א-ב</button>
        <button onClick={() => onSortChange('ROLE')} className={`min-h-[38px] px-2.5 rounded-xl border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${sortBy === 'ROLE' ? 'bg-brand-600 border-brand-600 text-white' : 'bg-white border-sky-200 hover:bg-sky-50'}`}><Shield size={12} /> תפקיד</button>
        <button onClick={() => onSortChange('RANK')} className={`min-h-[38px] px-2.5 rounded-xl border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${sortBy === 'RANK' ? 'bg-brand-600 border-brand-600 text-white' : 'bg-white border-sky-200 hover:bg-sky-50'}`}><ArrowUpNarrowWide size={12} /> דירוג</button>
      </div>
      <div className="relative w-full sm:w-64">
        <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input type="text" value={search} onChange={(e) => onSearchChange(e.target.value)} placeholder="חיפוש חבר ברשימה..." className="w-full min-h-[40px] pr-8 pl-3 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-brand-500" />
      </div>
    </div>
  </div>
);
