import React, { useEffect, useMemo, useState } from 'react';
import { ClubID } from '../../types';
import { PollEvent, PollManageActions } from '../../types/whatsapp';
import {
  dismissUnmatchedPollsForUser,
  filterVisibleUnmatchedPolls,
  getDismissedUnmatchedKeys,
} from '../../services/whatsapp/unmatchedDismissStorage';
import { AlertTriangle, Link2, Trash2, X } from 'lucide-react';
import { formatFirestoreErrorMessage } from '../../services/whatsapp/pollFormatting';

interface UnmatchedPollsNoticeProps {
  clubId?: ClubID;
  userId?: string;
  unmatchedPolls: PollEvent[];
  onLinkGroup: (groupKeyOrName: string, fallbackName?: string) => Promise<void>;
  pollManage?: PollManageActions;
  compact?: boolean;
}

export const UnmatchedPollsNotice: React.FC<UnmatchedPollsNoticeProps> = ({
  clubId, userId, unmatchedPolls, onLinkGroup, pollManage, compact = false,
}) => {
  const [busyPollId, setBusyPollId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [dismissedKeys, setDismissedKeys] = useState<Set<string>>(() => getDismissedUnmatchedKeys(clubId, userId));

  useEffect(() => {
    setDismissedKeys(getDismissedUnmatchedKeys(clubId, userId));
    setActionError(null);
  }, [clubId, userId]);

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
    setActionError(null);
    try {
      const fallback = poll.group && poll.group !== 'קבוצה כללית' ? poll.group : undefined;
      await onLinkGroup(target, fallback);
    } catch (err) {
      setActionError(formatFirestoreErrorMessage(err instanceof Error ? err.message : 'שגיאה בשיוך הקבוצה לחוג'));
    } finally {
      setBusyPollId(null);
    }
  };

  const handleDeleteAction = async (poll: PollEvent, permanent: boolean) => {
    if (!pollManage || busyPollId) return;
    setBusyPollId(poll.pollId);
    setActionError(null);
    try {
      if (permanent) await pollManage.onDeletePollsPermanent([poll]);
      else await pollManage.onHidePolls([poll]);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(formatFirestoreErrorMessage(err instanceof Error ? err.message : 'שגיאה בעדכון הסקר'));
    } finally {
      setBusyPollId(null);
    }
  };

  const handleDismissNotice = () => {
    setDismissedKeys(dismissUnmatchedPollsForUser(clubId, userId, visiblePolls));
  };

  return (
    <div className="border border-amber-200 bg-amber-50/70 rounded-2xl p-3.5 sm:p-4 space-y-3 text-right">
      <div className="flex items-start justify-between gap-3 text-xs text-amber-950">
        <div className="flex items-start gap-2.5 flex-1 min-w-0 leading-relaxed">
          <AlertTriangle size={16} className="text-amber-700 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-bold">
              נקלטו {visiblePolls.length} סקרים במערכת מקבוצות שאינן משויכות כרגע לחוג זה.
            </p>
            <p className="text-amber-800 mt-0.5">
              אם פרסמת סקר בבוט והוא אינו מוצג בחוג, ניתן לשייך את הקבוצה מכאן או למחוק את הסקר.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismissNotice}
          title="סגור הודעה (למשתמש זה בלבד)"
          aria-label="סגור הודעה"
          className="min-h-[36px] min-w-[36px] shrink-0 rounded-lg border border-amber-300/80 bg-white/90 text-amber-900 hover:bg-amber-100 flex items-center justify-center transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {actionError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
          {actionError}
        </div>
      )}

      <div className="divide-y divide-amber-200/70 border border-amber-200 rounded-xl bg-white">
        {topPolls.map((poll) => {
          const canLink = Boolean(poll.groupId || (poll.group && poll.group !== 'קבוצה כללית'));
          const isConfirming = confirmDeleteId === poll.pollId;
          return (
            <div key={poll.pollId} className="px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 truncate">{poll.question}</div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5 tabular-nums truncate">
                  <span className="font-semibold text-slate-700 truncate">{poll.group}</span>
                  <span aria-hidden="true">·</span>
                  <span>{poll.displayDate}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                {canLink && !isConfirming && (
                  <button
                    type="button"
                    disabled={busyPollId !== null}
                    onClick={() => handleLink(poll)}
                    className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1 min-h-[38px] whitespace-nowrap"
                  >
                    <Link2 size={13} />
                    <span>{busyPollId === poll.pollId ? 'משייך...' : 'שייך קבוצה זו'}</span>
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
                    <button
                      type="button"
                      disabled={busyPollId !== null}
                      onClick={() => setConfirmDeleteId(poll.pollId)}
                      title="הסר / מחק סקר"
                      aria-label="הסר או מחק סקר"
                      className="p-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 min-h-[38px] min-w-[38px] flex items-center justify-center"
                    >
                      <Trash2 size={14} />
                    </button>
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
