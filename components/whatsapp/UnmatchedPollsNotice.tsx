import React, { useEffect, useMemo, useState } from 'react';
import { ClubID } from '../../types';
import { PollEvent, PollManageActions } from '../../types/whatsapp';
import { PollManageModal } from './PollManageModal';
import {
  dismissUnmatchedPollsForClub,
  filterVisibleUnmatchedPolls,
  getDismissedUnmatchedKeys,
} from '../../services/whatsapp/unmatchedDismissStorage';
import { AlertTriangle, EyeOff, Link2, ListChecks, Trash2 } from 'lucide-react';

interface UnmatchedPollsNoticeProps {
  clubId?: ClubID;
  unmatchedPolls: PollEvent[];
  onLinkGroup: (groupKeyOrName: string) => Promise<void>;
  pollManage?: PollManageActions;
  onOpenManage?: () => void;
  compact?: boolean;
}

export const UnmatchedPollsNotice: React.FC<UnmatchedPollsNoticeProps> = ({
  clubId, unmatchedPolls, onLinkGroup, pollManage, onOpenManage, compact = false,
}) => {
  const [busyPollId, setBusyPollId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showInlineManage, setShowInlineManage] = useState(false);
  const [dismissedKeys, setDismissedKeys] = useState<Set<string>>(() => getDismissedUnmatchedKeys(clubId));

  useEffect(() => {
    setDismissedKeys(getDismissedUnmatchedKeys(clubId));
  }, [clubId]);

  const visiblePolls = useMemo(
    () => filterVisibleUnmatchedPolls(unmatchedPolls, dismissedKeys),
    [unmatchedPolls, dismissedKeys]
  );

  if (visiblePolls.length === 0) return null;

  const topPolls = visiblePolls.slice(0, compact ? 2 : 4);

  const handleLink = async (poll: PollEvent) => {
    const target = poll.groupId || poll.group;
    if (!target || target === 'קבוצה כללית' || busyPollId) return;
    setBusyPollId(poll.pollId);
    try { await onLinkGroup(target); } finally { setBusyPollId(null); }
  };

  const handleDeleteAction = async (poll: PollEvent, permanent: boolean) => {
    if (!pollManage || busyPollId) return;
    setBusyPollId(poll.pollId);
    try {
      if (permanent) await pollManage.onDeletePollsPermanent([poll]);
      else await pollManage.onHidePolls([poll]);
      setConfirmDeleteId(null);
    } finally {
      setBusyPollId(null);
    }
  };

  const handleDismissNotice = () => {
    setDismissedKeys(dismissUnmatchedPollsForClub(clubId, visiblePolls));
  };

  const handleManageClick = () => {
    if (onOpenManage) onOpenManage();
    else if (pollManage) setShowInlineManage(true);
  };

  return (
    <div className="border border-amber-200 bg-amber-50/60 rounded-2xl p-3.5 sm:p-4 space-y-2.5 text-right">
      <div className="flex items-start justify-between gap-2 text-xs text-amber-950 flex-wrap">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          <AlertTriangle size={16} className="text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">נקלטו {visiblePolls.length} סקרים במערכת מקבוצות שאינן משויכות כרגע לחוג זה.</span>
            <span className="block text-amber-800 mt-0.5">אם פרסמת סקר בבוט והוא אינו מוצג כאן, צוות את הקבוצה או נהל את הסקרים:</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          {(onOpenManage || pollManage) && (
            <button type="button" onClick={handleManageClick} className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-950 font-bold flex items-center gap-1 text-xs min-h-[38px] hover:bg-amber-100">
              <ListChecks size={13} /><span>מחיקה מרובה</span>
            </button>
          )}
          <button type="button" onClick={handleDismissNotice} title="הסתר הודעה זו עד שתיקלט קבוצה חדשה לחוג" className="px-2.5 py-1.5 rounded-lg border border-amber-300/80 bg-white/90 text-amber-900 font-bold flex items-center gap-1 text-xs min-h-[38px] hover:bg-amber-100">
            <EyeOff size={13} /><span>הסר עד קבוצה חדשה</span>
          </button>
        </div>
      </div>

      <div className="divide-y divide-amber-200/70 border border-amber-200 rounded-xl bg-white">
        {topPolls.map((poll) => {
          const canLink = Boolean(poll.groupId || (poll.group && poll.group !== 'קבוצה כללית'));
          const isConfirming = confirmDeleteId === poll.pollId;
          return (
            <div key={poll.pollId} className="px-3 py-2.5 flex items-center justify-between gap-2.5 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 truncate">{poll.question}</div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5 tabular-nums truncate">
                  <span className="font-semibold text-slate-700 truncate">{poll.group}</span>
                  <span aria-hidden="true">·</span><span>{poll.displayDate}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                {canLink && !isConfirming && (
                  <button type="button" disabled={busyPollId !== null} onClick={() => handleLink(poll)} className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1 min-h-[38px]">
                    <Link2 size={13} /><span>{busyPollId === poll.pollId ? 'משייך...' : 'צוות קבוצה זו'}</span>
                  </button>
                )}
                {pollManage && (
                  isConfirming ? (
                    <>
                      <button type="button" disabled={busyPollId !== null} onClick={() => handleDeleteAction(poll, false)} className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold min-h-[38px]">מהאתר בלבד</button>
                      <button type="button" disabled={busyPollId !== null} onClick={() => handleDeleteAction(poll, true)} className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold min-h-[38px]">גם מ-Firebase</button>
                      <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 min-h-[38px]">ביטול</button>
                    </>
                  ) : (
                    <button type="button" disabled={busyPollId !== null} onClick={() => setConfirmDeleteId(poll.pollId)} title="הסר / מחק סקר" className="p-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 min-h-[38px] min-w-[38px] flex items-center justify-center">
                      <Trash2 size={14} />
                    </button>
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showInlineManage && pollManage && <PollManageModal manage={pollManage} onClose={() => setShowInlineManage(false)} />}
    </div>
  );
};
