import React, { useEffect, useState } from 'react';
import { ClubID, Person, Role } from '../../types';
import { MatchCandidate, PollEvent, PollManageActions, ResolvedPollSummary, WhatsAppMemberMapping } from '../../types/whatsapp';
import { PollSelectorDropdown } from './PollSelectorDropdown';
import { VoterLinkModal } from './VoterLinkModal';
import { WhatsAppRosterModal } from './WhatsAppRosterModal';
import { PollManageModal } from './PollManageModal';
import { SessionPollEmptyStates } from './SessionPollEmptyStates';
import { ClipboardCheck, Download, RefreshCw, UserCheck } from 'lucide-react';

interface SessionPollBarProps {
  activeClub: ClubID;
  polls: PollEvent[];
  activePoll: PollEvent | null;
  summary: ResolvedPollSummary | null;
  people: Person[];
  presentIds: string[];
  linkedGroups: string[];
  availableGroups: string[];
  mappings: WhatsAppMemberMapping[];
  syncCandidates: MatchCandidate[];
  isLoading: boolean;
  error: string | null;
  onSelectPoll: (pollId: string) => void;
  onLinkGroup: (groupName: string) => Promise<void>;
  onApplyAttendance: (mode: 'REPLACE' | 'MERGE') => void;
  onLinkVoter: (voter: any, personId: string) => Promise<void>;
  onAddGuest: (voter: any, persistToClub: boolean) => Promise<any>;
  onConfirmCandidate: (c: MatchCandidate, role?: Role) => Promise<void>;
  onImportRoster: (entries: Array<{ mapping: WhatsAppMemberMapping; role: Role; isSkipper?: boolean }>) => Promise<number>;
  onUpdatePersonRole: (person: Person, role: Role, isSkipper?: boolean) => Promise<void>;
  pollManage?: PollManageActions;
  pendingReviewCount?: number;
  onOpenQuickReview?: () => void;
  onRetry: () => void;
}

export const SessionPollBar: React.FC<SessionPollBarProps> = ({
  activeClub, polls, activePoll, summary, people, presentIds, linkedGroups, availableGroups,
  mappings, syncCandidates, isLoading, error,
  onSelectPoll, onLinkGroup, onApplyAttendance, onLinkVoter, onAddGuest,
  onConfirmCandidate, onImportRoster, onUpdatePersonRole, pollManage, pendingReviewCount = 0, onOpenQuickReview, onRetry,
}) => {
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showRosterModal, setShowRosterModal] = useState(false);
  const [showModeChoice, setShowModeChoice] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);

  const presentSet = new Set(presentIds);
  const toAddCount = summary ? summary.attendingPersonIds.filter((id) => !presentSet.has(id)).length : 0;
  const declinedStillPresent = summary
    ? Object.entries(summary.personStatusMap).filter(([id, st]) => st.intent === 'DECLINING' && presentSet.has(id)).length
    : 0;
  const pendingSyncCount = toAddCount + declinedStillPresent;
  const hasPendingSync = pendingSyncCount > 0;

  useEffect(() => {
    setShowModeChoice(false);
  }, [activePoll?.pollId, hasPendingSync]);

  const openRosterModal = () => {
    setShowModeChoice(false); setShowLinkModal(false); setShowManageModal(false); setShowRosterModal(true);
  };
  const openLinkModal = () => {
    setShowModeChoice(false); setShowRosterModal(false); setShowManageModal(false); setShowLinkModal(true);
  };
  const openManageModal = () => {
    setShowModeChoice(false); setShowRosterModal(false); setShowLinkModal(false); setShowManageModal(true);
  };

  if (!isLoading && !error && linkedGroups.length === 0) {
    return null;
  }

  if (isLoading || error || polls.length === 0 || !activePoll || !summary) {
    return (
      <SessionPollEmptyStates
        isLoading={isLoading} error={error} linkedGroups={linkedGroups}
        activeClub={activeClub} mappings={mappings} people={people} syncCandidates={syncCandidates}
        pollManage={pollManage} pendingReviewCount={pendingReviewCount} showRosterModal={showRosterModal} showManageModal={showManageModal}
        onRetry={onRetry} onOpenRoster={openRosterModal} onOpenManage={openManageModal}
        onOpenQuickReview={onOpenQuickReview}
        onCloseRoster={() => setShowRosterModal(false)} onCloseManage={() => setShowManageModal(false)}
        onConfirmCandidate={onConfirmCandidate} onImportRoster={onImportRoster} onUpdatePersonRole={onUpdatePersonRole}
      />
    );
  }

  const { counts } = summary;
  const handleLoadClick = () => {
    if (!hasPendingSync) return;
    if (presentIds.length > 0) setShowModeChoice((v) => !v);
    else onApplyAttendance('REPLACE');
  };

  return (
    <div className="border border-slate-200 rounded-2xl p-3.5 sm:p-4 bg-white space-y-3">
      <PollSelectorDropdown polls={polls} activePoll={activePoll} onSelectPoll={onSelectPoll} pollManage={pollManage} onOpenManage={openManageModal} />

      <div className="space-y-2 sm:space-y-0 sm:flex sm:items-center sm:flex-wrap sm:gap-2">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            disabled={!hasPendingSync}
            onClick={handleLoadClick}
            title={hasPendingSync ? 'טען שינויי נוכחות מהסקר' : 'הנוכחות כבר מסונכרנת עם הסקר'}
            className={hasPendingSync
              ? 'flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors min-h-[40px] whitespace-nowrap'
              : 'flex-1 sm:flex-initial px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-400 text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap cursor-default opacity-80'}
          >
            <Download size={14} className="shrink-0" />
            <span className="truncate">{hasPendingSync ? `טען מהסקר (${pendingSyncCount})` : 'טען מהסקר'}</span>
          </button>
          <button
            type="button"
            onClick={onRetry}
            title="רענן נתוני סקר"
            aria-label="רענן נתוני סקר"
            className="px-3 sm:px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] shrink-0 text-xs font-bold transition-colors"
          >
            <RefreshCw size={14} />
            <span className="sm:hidden">רענן</span>
          </button>
        </div>

        {(Boolean(pendingReviewCount > 0 && onOpenQuickReview) || counts.unmappedAttending > 0) && (
          <div className={`grid gap-2 w-full sm:w-auto sm:flex sm:items-center ${pendingReviewCount > 0 && onOpenQuickReview && counts.unmappedAttending > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {pendingReviewCount > 0 && onOpenQuickReview && (
              <button
                type="button"
                onClick={onOpenQuickReview}
                className="w-full sm:w-auto px-2.5 sm:px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap transition-colors min-w-0"
              >
                <ClipboardCheck size={14} className="text-amber-700 shrink-0" />
                <span className="truncate">דורשים הגדרה ({pendingReviewCount})</span>
              </button>
            )}
            {counts.unmappedAttending > 0 && (
              <button
                type="button"
                onClick={openLinkModal}
                className="w-full sm:w-auto px-2.5 sm:px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap transition-colors min-w-0"
              >
                <UserCheck size={14} className="shrink-0" />
                <span className="truncate">זהה לא משויכים ({counts.unmappedAttending})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {showModeChoice && hasPendingSync && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2.5 flex-wrap text-xs">
          <span className="font-semibold text-slate-700">כבר מסומנים {presentIds.length} משתתפים באימון. כיצד לטעון מהסקר?</span>
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" onClick={() => { onApplyAttendance('MERGE'); setShowModeChoice(false); }} className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 font-bold text-slate-800 hover:bg-slate-100 whitespace-nowrap min-h-[34px]">הוסף לנוכחים הקיימים</button>
            <button type="button" onClick={() => { onApplyAttendance('REPLACE'); setShowModeChoice(false); }} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800 whitespace-nowrap min-h-[34px]">החלף לפי הסקר בלבד</button>
            <button type="button" onClick={() => setShowModeChoice(false)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-100 whitespace-nowrap min-h-[34px]">ביטול</button>
          </div>
        </div>
      )}

      {showLinkModal && <VoterLinkModal voters={summary.voters} people={people} onLink={onLinkVoter} onAddGuest={async (v, persist) => { await onAddGuest(v, persist); }} onClose={() => setShowLinkModal(false)} />}
      {showRosterModal && <WhatsAppRosterModal activeClub={activeClub} linkedGroups={linkedGroups} mappings={mappings} people={people} syncCandidates={syncCandidates} onConfirmCandidate={onConfirmCandidate} onImportEntries={onImportRoster} onUpdatePersonRole={onUpdatePersonRole} onClose={() => setShowRosterModal(false)} />}
      {showManageModal && pollManage && <PollManageModal manage={pollManage} onClose={() => setShowManageModal(false)} />}
    </div>
  );
};
