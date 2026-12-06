import React, { useEffect, useRef, useState } from 'react';
import { PollEvent, PollManageActions } from '../../types/whatsapp';
import { ChevronDown, ListChecks, Palette, Trash2 } from 'lucide-react';
import { PollColorPaletteBar, PollConfirmDeleteBar, PollDropdownList } from './PollDropdownMenu';

interface PollSelectorDropdownProps {
  polls: PollEvent[];
  activePoll: PollEvent | null;
  onSelectPoll: (pollId: string) => void;
  onChangeColor?: (pollId: string, colorId: string) => void;
  pollManage?: PollManageActions;
  onOpenManage?: () => void;
}

export const PollSelectorDropdown: React.FC<PollSelectorDropdownProps> = ({
  polls, activePoll, onSelectPoll, onChangeColor, pollManage, onOpenManage,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const [confirmPollId, setConfirmPollId] = useState<string | null>(null);
  const [busyMode, setBusyMode] = useState<'SITE' | 'PERM' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsOpen(false);
    setShowColors(false);
    setConfirmPollId(null);
  }, [activePoll?.pollId]);

  useEffect(() => {
    if (!isOpen && !showColors && !confirmPollId) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setShowColors(false);
        setConfirmPollId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setShowColors(false);
        setConfirmPollId(null);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, showColors, confirmPollId]);

  if (!activePoll) return null;
  const confirmPoll = confirmPollId ? polls.find((p) => p.pollId === confirmPollId) || null : null;

  const runAction = async (mode: 'SITE' | 'PERM') => {
    if (!confirmPoll || !pollManage || busyMode) return;
    setBusyMode(mode);
    try {
      if (mode === 'SITE') await pollManage.onHidePolls([confirmPoll]);
      else await pollManage.onDeletePollsPermanent([confirmPoll]);
      setConfirmPollId(null);
      setIsOpen(false);
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full min-w-0">
      <div className="flex items-stretch gap-1.5 sm:gap-2 w-full min-w-0">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => { setShowColors(false); setConfirmPollId(null); setIsOpen((v) => !v); }}
          className={`flex-1 min-w-0 overflow-hidden flex items-center gap-2.5 px-3 sm:px-3.5 py-2 rounded-xl border ${activePoll.colorToken.borderClass} ${activePoll.colorToken.surfaceClass} hover:opacity-95 transition-opacity text-right min-h-[48px]`}
        >
          <span className={`w-3 h-3 rounded-full shrink-0 ${activePoll.colorToken.dotClass}`} />
          <div className="text-right min-w-0 flex-1 overflow-hidden">
            <div className={`text-sm font-bold truncate ${activePoll.colorToken.textClass}`}>{activePoll.question}</div>
            <div className="text-xs text-slate-600 flex items-center gap-1.5 tabular-nums min-w-0 overflow-hidden">
              <span className="shrink-0 whitespace-nowrap">{activePoll.displayDate}</span>
              {activePoll.displayTime && (
                <>
                  <span aria-hidden="true" className="shrink-0">·</span>
                  <span className="shrink-0 whitespace-nowrap">{activePoll.displayTime}</span>
                </>
              )}
              <span aria-hidden="true" className="shrink-0">·</span>
              <span className="truncate min-w-0">{activePoll.group}</span>
              {polls.length > 1 && (
                <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-slate-500">({polls.length} סקרים)</span>
              )}
            </div>
          </div>
          <ChevronDown size={16} className={`text-slate-500 shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {onChangeColor && (
          <button
            type="button"
            title="שנה צבע סקר"
            onClick={() => { setIsOpen(false); setConfirmPollId(null); setShowColors((v) => !v); }}
            className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors min-h-[48px] min-w-[42px] sm:min-w-[44px] flex items-center justify-center shrink-0"
          >
            <Palette size={17} />
          </button>
        )}

        {pollManage && (
          <button
            type="button"
            title="מחק / הסר סקר נוכחי"
            onClick={() => { setIsOpen(false); setShowColors(false); setConfirmPollId((id) => (id === activePoll.pollId ? null : activePoll.pollId)); }}
            className="p-2.5 rounded-xl border border-slate-200 bg-white text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors min-h-[48px] min-w-[42px] sm:min-w-[44px] flex items-center justify-center shrink-0"
          >
            <Trash2 size={17} />
          </button>
        )}

        {onOpenManage && (
          <button
            type="button"
            title="מחיקה מרובה וארכיון סקרים"
            onClick={() => { setIsOpen(false); setShowColors(false); setConfirmPollId(null); onOpenManage(); }}
            className="px-2.5 sm:px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-1.5 min-h-[48px] min-w-[42px] shrink-0 whitespace-nowrap"
          >
            <ListChecks size={16} />
            <span className="hidden sm:inline">מחיקה מרובה</span>
          </button>
        )}
      </div>

      {confirmPoll && pollManage && (
        <PollConfirmDeleteBar poll={confirmPoll} busyMode={busyMode} onAction={runAction} onCancel={() => setConfirmPollId(null)} />
      )}

      {showColors && onChangeColor && (
        <PollColorPaletteBar
          activeColorId={activePoll.colorToken.id}
          onSelectColor={(colorId) => { onChangeColor(activePoll.pollId, colorId); setShowColors(false); }}
        />
      )}

      {isOpen && (
        <PollDropdownList
          polls={polls}
          activePollId={activePoll.pollId}
          pollManage={pollManage}
          onSelect={(pollId) => { onSelectPoll(pollId); setIsOpen(false); }}
          onRequestDelete={(pollId) => { setConfirmPollId(pollId); setIsOpen(false); setShowColors(false); }}
        />
      )}
    </div>
  );
};
