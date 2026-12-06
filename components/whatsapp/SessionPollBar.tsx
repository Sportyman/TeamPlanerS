import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClubID, Person, Role } from '../../types';
import { MatchCandidate, PollEvent, PollManageActions, ResolvedPollSummary, WhatsAppMemberMapping } from '../../types/whatsapp';
import { PollSelectorDropdown } from './PollSelectorDropdown';
import { VoterLinkModal } from './VoterLinkModal';
import { WhatsAppRosterModal } from './WhatsAppRosterModal';
import { PollManageModal } from './PollManageModal';
import { SessionPollEmptyStates } from './SessionPollEmptyStates';
import { Download, MessageSquare, RefreshCw, UserCheck, Users } from 'lucide-react';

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
  onRetry: () => void;
}

export const SessionPollBar: React.FC<SessionPollBarProps> = ({
  activeClub, polls, activePoll, summary, people, presentIds, linkedGroups, availableGroups,
  mappings, syncCandidates, isLoading, error,
  onSelectPoll, onLinkGroup, onApplyAttendance, onLinkVoter, onAddGuest,
  onConfirmCandidate, onImportRoster, onUpdatePersonRole, pollManage, onRetry,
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

  if (isLoading || error || linkedGroups.length === 0 || polls.length === 0 || !activePoll || !summary) {
    return (
      <SessionPollEmptyStates
        isLoading={isLoading} error={error} linkedGroups={linkedGroups} availableGroups={availableGroups}
        activeClub={activeClub} mappings={mappings} people={people} syncCandidates={syncCandidates}
        pollManage={pollManage} showRosterModal={showRosterModal} showManageModal={showManageModal}
        onRetry={onRetry} onLinkGroup={onLinkGroup} onOpenRoster={openRosterModal} onOpenManage={openManageModal}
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-slate-500 flex-wrap min-w-0">
          <MessageSquare size={14} className="text-emerald-600 shrink-0" />
          <span className="whitespace-nowrap">סנכרון סקר וואטסאפ</span>
          <span aria-hidden="true">·</span>
          <Link to="/app/whatsapp" className="text-brand-600 hover:underline whitespace-nowrap">מסך ניהול ומיפוי</Link>
          <button type="button" onClick={onRetry} className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 px-1.5 py-1 rounded-lg flex items-center gap-1 whitespace-nowrap" title="רענן נתוני סקר">
            <RefreshCw size={12} /><span>רענן</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <button type="button" onClick={openRosterModal} className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 min-h-[36px] whitespace-nowrap">
            <Users size={14} /> <span>חברי וואטסאפ ({mappings.length})</span>
          </button>
          <button
            type="button"
            disabled={!hasPendingSync}
            onClick={handleLoadClick}
            title={hasPendingSync ? 'טען שינויי נוכחות מהסקר' : 'הנוכחות כבר מסונכרנת עם הסקר'}
            className={hasPendingSync
              ? 'px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors min-h-[36px] whitespace-nowrap'
              : 'px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-400 text-xs font-bold flex items-center gap-1.5 min-h-[36px] whitespace-nowrap cursor-default opacity-80'}
          >
            <Download size={14} /> <span>{hasPendingSync ? `טען מהסקר (${pendingSyncCount})` : 'טען מהסקר'}</span>
          </button>
          {counts.unmappedAttending > 0 && (
            <button type="button" onClick={openLinkModal} className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 text-xs font-bold flex items-center gap-1.5 min-h-[36px] whitespace-nowrap">
              <UserCheck size={14} /> <span>זהה לא משויכים ({counts.unmappedAttending})</span>
            </button>
          )}
        </div>
      </div>

      <PollSelectorDropdown polls={polls} activePoll={activePoll} onSelectPoll={onSelectPoll} pollManage={pollManage} onOpenManage={openManageModal} />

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

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 border-t border-slate-100 pt-2.5 tabular-nums">
        <span className="font-bold text-emerald-700">מגיעים בסקר: {counts.totalAttending}</span>
        <span aria-hidden="true">·</span><span>מתנדבים: {counts.volunteers + counts.instructors}</span>
        <span aria-hidden="true">·</span><span>חברים: {counts.members}</span>
        <span aria-hidden="true">·</span><span>אורחים: {counts.guests}</span>
        <span aria-hidden="true">·</span><span className="text-red-700">לא מגיעים: {counts.declining}</span>
        {counts.unmappedAttending > 0 && (<><span aria-hidden="true">·</span><span className="font-semibold text-amber-800">ממתינים לזיהוי: {counts.unmappedAttending}</span></>)}
      </div>

      {showLinkModal && <VoterLinkModal voters={summary.voters} people={people} onLink={onLinkVoter} onAddGuest={async (v, persist) => { await onAddGuest(v, persist); }} onClose={() => setShowLinkModal(false)} />}
      {showRosterModal && <WhatsAppRosterModal activeClub={activeClub} linkedGroups={linkedGroups} mappings={mappings} people={people} syncCandidates={syncCandidates} onConfirmCandidate={onConfirmCandidate} onImportEntries={onImportRoster} onUpdatePersonRole={onUpdatePersonRole} onClose={() => setShowRosterModal(false)} />}
      {showManageModal && pollManage && <PollManageModal manage={pollManage} onClose={() => setShowManageModal(false)} />}
    </div>
  );
};
