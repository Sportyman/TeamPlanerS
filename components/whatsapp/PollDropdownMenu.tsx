import React from 'react';
import { PollEvent, PollManageActions } from '../../types/whatsapp';
import { POLL_COLOR_PALETTE } from '../../config/whatsappDefaults';
import { Archive, Trash2 } from 'lucide-react';

interface PollConfirmDeleteBarProps {
  poll: PollEvent;
  busyMode: 'SITE' | 'PERM' | null;
  onAction: (mode: 'SITE' | 'PERM') => void;
  onCancel: () => void;
}

export const PollConfirmDeleteBar: React.FC<PollConfirmDeleteBarProps> = ({
  poll, busyMode, onAction, onCancel,
}) => (
  <div className="mt-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2 flex-wrap text-xs relative z-20">
    <span className="font-bold text-slate-900 min-w-0 flex-1 truncate">פעולה על &quot;{poll.question}&quot;:</span>
    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
      <button type="button" disabled={busyMode !== null} onClick={() => onAction('SITE')} className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 text-amber-900 font-bold flex items-center gap-1 min-h-[34px]">
        <Archive size={13} /><span>{busyMode === 'SITE' ? 'מסיר...' : 'מהאתר בלבד (שמור תיעוד)'}</span>
      </button>
      <button type="button" disabled={busyMode !== null} onClick={() => onAction('PERM')} className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold min-h-[34px]">
        {busyMode === 'PERM' ? 'מוחק...' : 'מחק גם מ-Firebase'}
      </button>
      <button type="button" onClick={onCancel} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold min-h-[34px]">ביטול</button>
    </div>
  </div>
);

interface PollColorPaletteBarProps {
  activeColorId: string;
  onSelectColor: (colorId: string) => void;
}

export const PollColorPaletteBar: React.FC<PollColorPaletteBarProps> = ({
  activeColorId, onSelectColor,
}) => (
  <div className="mt-2 p-2.5 bg-white border border-slate-200 rounded-xl shadow-md flex items-center gap-2 flex-wrap relative z-20">
    <span className="text-xs font-semibold text-slate-600 ml-1">צבע סקר:</span>
    {POLL_COLOR_PALETTE.map((c) => (
      <button
        key={c.id}
        type="button"
        onClick={() => onSelectColor(c.id)}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap ${
          activeColorId === c.id ? 'border-slate-900 bg-slate-100 text-slate-900' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
        }`}
      >
        <span className={`w-2.5 h-2.5 rounded-full ${c.dotClass}`} /><span>{c.label}</span>
      </button>
    ))}
  </div>
);

interface PollDropdownListProps {
  polls: PollEvent[];
  activePollId: string;
  pollManage?: PollManageActions;
  onSelect: (pollId: string) => void;
  onRequestDelete: (pollId: string) => void;
}

export const PollDropdownList: React.FC<PollDropdownListProps> = ({
  polls, activePollId, pollManage, onSelect, onRequestDelete,
}) => (
  <div
    role="listbox"
    className="absolute right-0 top-full mt-1.5 w-full sm:max-w-lg max-w-[calc(100vw-2rem)] max-h-80 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl z-40 divide-y divide-slate-100"
  >
    {polls.map((poll) => {
      const isSelected = poll.pollId === activePollId;
      return (
        <div key={poll.pollId} className={`flex items-stretch transition-colors ${isSelected ? 'bg-slate-50' : 'hover:bg-slate-50'}`}>
          <button
            type="button"
            onClick={() => onSelect(poll.pollId)}
            className="flex-1 p-3 text-right flex items-start gap-3 min-w-0 overflow-hidden"
          >
            <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${poll.colorToken.dotClass}`} />
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="text-sm font-bold text-slate-900 truncate">{poll.question}</div>
              <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 tabular-nums min-w-0 overflow-hidden">
                <span className="shrink-0">{poll.displayDate}</span>
                {poll.displayTime && (
                  <>
                    <span aria-hidden="true" className="shrink-0">·</span>
                    <span className="shrink-0">{poll.displayTime}</span>
                  </>
                )}
                <span aria-hidden="true" className="shrink-0">·</span>
                <span className="truncate min-w-0">{poll.group}</span>
              </div>
            </div>
          </button>
          {pollManage && (
            <button
              type="button"
              title="מחק / הסר סקר"
              onClick={() => onRequestDelete(poll.pollId)}
              className="px-3 text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      );
    })}
  </div>
);
