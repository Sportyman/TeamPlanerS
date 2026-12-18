import React from 'react';
import { CheckSquare, Redo2, Search, Square, Undo2, UserPlus } from 'lucide-react';
import { AttendanceSortDropdown } from './AttendanceSortDropdown';

export type SortType = 'ATTENDANCE' | 'ROLE' | 'NAME' | 'RANK';

interface AttendanceToolbarProps {
  stats: { vols: number; mems: number; guests?: number; skippers: number };
  presentCount: number;
  totalCount: number;
  sortBy: SortType;
  search: string;
  canUndo: boolean;
  undoLabel?: string;
  canRedo?: boolean;
  redoLabel?: string;
  showSkipper?: boolean;
  onSortChange: (sort: SortType) => void;
  onSearchChange: (val: string) => void;
  onAddQuick: () => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onUndo: () => void;
  onRedo?: () => void;
}

export const AttendanceToolbar: React.FC<AttendanceToolbarProps> = ({
  stats, presentCount, totalCount, sortBy, search, canUndo, undoLabel, canRedo = false, redoLabel, showSkipper = true,
  onSortChange, onSearchChange, onAddQuick, onSelectAll, onClearAll, onUndo, onRedo,
}) => (
  <div className="flex flex-col gap-3">
    <div className="min-w-0 border-b border-sky-100 pb-3">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">מי הגיע היום?</h2>
        <button onClick={onAddQuick} data-tooltip="הוספת משתתף קבוע או אורח חד-פעמי לאימון" className="min-h-[36px] tile-3d text-brand-700 px-3 rounded-xl flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap">
          <UserPlus size={14} /> הוספת משתתף / אורח
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs font-bold text-slate-600 tabular-nums">
        <span className="text-orange-700">מתנדבים: {stats.vols}</span>
        <span aria-hidden="true">·</span>
        <span className="text-sky-700">חברים: {stats.mems}</span>
        {(stats.guests || 0) > 0 && (<><span aria-hidden="true">·</span><span className="text-violet-700">אורחים: {stats.guests}</span></>)}
        {showSkipper && stats.skippers > 0 && (<><span aria-hidden="true">·</span><span className="text-blue-700">מפקדי סירה: {stats.skippers}</span></>)}
        <span aria-hidden="true">·</span>
        <span className="text-slate-900">סה״כ מסומנים: {presentCount} / {totalCount}</span>
      </div>
    </div>

    <div className="relative w-full sm:w-72">
      <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input type="text" value={search} onChange={(e) => onSearchChange(e.target.value)} placeholder="חיפוש חבר ברשימה..." className="w-full min-h-[38px] pr-8 pl-3 py-1.5 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-brand-500" />
    </div>

    <div className="flex items-center gap-1 sm:gap-2 flex-nowrap w-full sm:w-auto min-w-0">
      <AttendanceSortDropdown sortBy={sortBy} onSortChange={onSortChange} />
      {canRedo && onRedo ? (
        <div className="inline-flex items-stretch rounded-xl border border-amber-200 overflow-hidden bg-amber-50 flex-1 sm:flex-initial min-w-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title={undoLabel ? `בטל: ${undoLabel}` : 'אין פעולה אחרונה לביטול'}
            className="min-h-[38px] flex-1 sm:flex-initial justify-center flex items-center gap-1 px-1.5 sm:px-2.5 hover:bg-amber-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-60 text-amber-900 transition-colors font-extrabold text-[11px] sm:text-[13px] whitespace-nowrap min-w-0"
          >
            <Undo2 size={12} className="shrink-0" /> <span>ביטול</span>
          </button>
          <div className="w-px bg-amber-200 shrink-0" aria-hidden="true" />
          <button
            type="button"
            onClick={onRedo}
            title={redoLabel ? `החזר: ${redoLabel}` : 'החזר פעולה שבוטלה'}
            className="min-h-[38px] flex-1 sm:flex-initial justify-center flex items-center gap-1 px-1.5 sm:px-2.5 bg-sky-50 hover:bg-sky-100 text-sky-900 transition-colors font-extrabold text-[11px] sm:text-[13px] whitespace-nowrap min-w-0"
          >
            <Redo2 size={12} className="shrink-0" /> <span>החזר</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title={undoLabel ? `בטל: ${undoLabel}` : 'אין פעולה אחרונה לביטול'}
          className="min-h-[38px] flex-1 sm:flex-initial justify-center flex items-center gap-1 px-1.5 sm:px-3 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-60 border border-amber-200 disabled:border-slate-200 text-amber-900 rounded-xl transition-all font-extrabold text-[11px] sm:text-[13px] whitespace-nowrap min-w-0"
        >
          <Undo2 size={13} className="shrink-0" /> <span>ביטול</span>
        </button>
      )}
      <button onClick={onSelectAll} data-tooltip="סימון כל המשתתפים ברשימה כנוכחים" className="min-h-[38px] flex-1 sm:flex-initial justify-center flex items-center gap-1 px-1.5 sm:px-3 tile-3d text-slate-800 rounded-xl font-extrabold text-[11px] sm:text-[13px] whitespace-nowrap min-w-0">
        <CheckSquare size={13} className="shrink-0" /> <span>בחר הכל</span>
      </button>
      <button onClick={onClearAll} data-tooltip="ביטול הסימון מכל המשתתפים ברשימה" className="min-h-[38px] flex-1 sm:flex-initial justify-center flex items-center gap-1 px-1.5 sm:px-3 tile-3d text-slate-800 rounded-xl font-extrabold text-[11px] sm:text-[13px] whitespace-nowrap min-w-0">
        <Square size={13} className="shrink-0" /> <span>נקה</span>
      </button>
    </div>
  </div>
);
