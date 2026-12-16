import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Person, Role } from '../../types';
import { ArrowLeft, CalendarClock, ChevronDown, ChevronUp, MessageSquare } from 'lucide-react';
import { PersonEditorModal } from '../dashboard/PersonEditorModal';
import { useAppStore } from '../../store';
import { usePermissions } from '../../hooks/usePermissions';
import { addPersonToClubCloud } from '../../services/syncService';
import { useWhatsAppPolls } from '../../hooks/useWhatsAppPolls';
import { sortAttendancePeople } from '../../services/whatsapp/rosterMerge';
import { SessionPollBar } from '../whatsapp/SessionPollBar';
import { VoteAlertsBanner } from '../whatsapp/VoteAlertsBanner';
import { RoleStreakSuggestionsBanner } from '../whatsapp/RoleStreakSuggestionsBanner';
import { UnmatchedPollsNotice } from '../whatsapp/UnmatchedPollsNotice';
import { AttendanceCategorySection } from './AttendanceCategorySection';
import { AttendanceToolbar, SortType } from './AttendanceToolbar';
import { ParticipantContactSheet } from './ParticipantContactSheet';
import { QuickReviewModal } from './QuickReviewModal';
import { getClubCapabilities } from '../../services/clubCapabilitiesService';
import { getDefaultBoatDefs } from '../../services/clubEquipmentService';
import { getPendingReviewPeople } from '../../services/session/quickReviewService';
import {
  CATEGORY_BUCKET_META,
  computeNotInWhatsAppSet,
  getOrderedCategoryBuckets,
  resolveCategoryOrder,
} from '../../services/session/attendanceGrouping';

type WhatsAppHookState = ReturnType<typeof useWhatsAppPolls>;

interface AttendanceListProps {
  people: Person[];
  presentIds: string[];
  whatsappState: WhatsAppHookState;
  onToggle: (id: string) => void;
  onBulkSelect: (ids: string[], label?: string) => void;
  onNext: () => void;
}

export const AttendanceList: React.FC<AttendanceListProps> = ({
  people, presentIds, whatsappState, onToggle, onBulkSelect, onNext,
}) => {
  const { user, clubs, clubSettings, activeClub, people: storePeople, setPeople, attendanceHistories, attendanceRedoHistories, undoAttendance, redoAttendance, addNotification } = useAppStore();
  const { canViewPhones, canViewMedical } = usePermissions();
  const [sortBy, setSortBy] = useState<SortType>('ATTENDANCE');
  const [search, setSearch] = useState('');
  const [showDeclining, setShowDeclining] = useState(false);
  const [showUnchecked, setShowUnchecked] = useState(false);
  const [isAddingQuickly, setIsAddingQuickly] = useState(false);
  const [showQuickReview, setShowQuickReview] = useState(false);
  const [inspectPerson, setInspectPerson] = useState<Person | null>(null);
  const [sectionFlash, setSectionFlash] = useState(false);
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set());
  const prevAlertIdRef = useRef<string | null>(null);

  const {
    polls, unmatchedPolls, activePoll, setSelectedPollId, summary, clubConfig, linkedGroupItems, availableGroups, effectiveClubPeople,
    mappings, syncCandidates, voteAlerts, dismissAlert, clearAlerts, isLoading: isPollLoading, error: pollError,
    retry: retryPolls, applyPollAttendance, linkVoterToPerson, addGuestFromVoter, linkClubGroup,
    confirmSyncCandidate, importRosterMembers, updateMemberRole, pollManageActions,
    roleSuggestions, acceptRoleSuggestion, dismissRoleSuggestion,
  } = whatsappState;
  const linkedGroupNames = useMemo(() => (linkedGroupItems.length > 0 ? linkedGroupItems.map((i) => i.name) : clubConfig.linkedGroups), [linkedGroupItems, clubConfig.linkedGroups]);

  useEffect(() => {
    const newestId = voteAlerts[0]?.id || null;
    if (!newestId || prevAlertIdRef.current === newestId) return;
    prevAlertIdRef.current = newestId;
    const ids = new Set(voteAlerts.slice(0, 4).map((a) => a.personId).filter((id): id is string => Boolean(id)));
    setFlashIds(ids);
    setSectionFlash(true);
    const t = setTimeout(() => { setSectionFlash(false); setFlashIds(new Set()); }, 2000);
    return () => clearTimeout(t);
  }, [voteAlerts]);

  const displayPeople = useMemo(() => (effectiveClubPeople.length > 0 ? effectiveClubPeople : people), [people, effectiveClubPeople]);

  const sortList = (list: Person[]) => {
    const copy = [...list];
    if (sortBy === 'NAME') return copy.sort((a, b) => a.name.localeCompare(b.name, 'he'));
    if (sortBy === 'RANK') return copy.sort((a, b) => (b.rank - a.rank) || a.name.localeCompare(b.name, 'he'));
    if (sortBy === 'ROLE') {
      const order: Record<Role, number> = { [Role.INSTRUCTOR]: 0, [Role.VOLUNTEER]: 1, [Role.MEMBER]: 2, [Role.GUEST]: 3, [Role.UNASSIGNED]: 4 };
      return copy.sort((a, b) => (order[a.role] - order[b.role]) || a.name.localeCompare(b.name, 'he'));
    }
    return sortAttendancePeople(copy);
  };

  const { checkedPeople, decliningPeople, uncheckedPeople } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q ? displayPeople.filter((p) => p.name.toLowerCase().includes(q) || (p.phone || '').includes(q)) : displayPeople;
    const presentSet = new Set(presentIds);
    const checked: Person[] = [];
    const declining: Person[] = [];
    const unchecked: Person[] = [];

    filtered.forEach((p) => {
      if (presentSet.has(p.id)) {
        checked.push(p);
      } else if (summary?.personStatusMap[p.id]?.intent === 'DECLINING') {
        declining.push(p);
      } else {
        unchecked.push(p);
      }
    });

    return {
      checkedPeople: sortList(checked),
      decliningPeople: sortList(declining),
      uncheckedPeople: sortList(unchecked),
    };
  }, [displayPeople, search, presentIds, sortBy, summary]);

  const categoryOrder = useMemo(
    () => resolveCategoryOrder(activePoll, clubConfig.keywordRules),
    [activePoll, clubConfig.keywordRules]
  );

  const firstCheckedBucket = useMemo(() => {
    const buckets = getOrderedCategoryBuckets(checkedPeople, categoryOrder);
    return buckets[0] || null;
  }, [checkedPeople, categoryOrder]);

  const notInWhatsAppIds = useMemo(
    () => computeNotInWhatsAppSet(displayPeople, mappings, activeClub, linkedGroupNames.length > 0, summary),
    [displayPeople, mappings, activeClub, linkedGroupNames.length, summary]
  );

  const pendingReviewPeople = useMemo(
    () => getPendingReviewPeople(displayPeople, presentIds, summary),
    [displayPeople, presentIds, summary]
  );

  const isSearching = search.trim().length > 0;
  const isDecliningVisible = showDeclining || isSearching;
  const isUncheckedVisible = showUnchecked || isSearching;

  const stats = {
    vols: displayPeople.filter((p) => presentIds.includes(p.id) && (p.role === Role.VOLUNTEER || p.role === Role.INSTRUCTOR)).length,
    mems: displayPeople.filter((p) => presentIds.includes(p.id) && p.role === Role.MEMBER).length,
    guests: displayPeople.filter((p) => presentIds.includes(p.id) && p.role === Role.GUEST).length,
    skippers: displayPeople.filter((p) => presentIds.includes(p.id) && p.isSkipper).length,
  };
  const storedDefs = activeClub ? clubSettings[activeClub]?.boatDefinitions : undefined;
  const activeClubObj = activeClub ? (clubs.find((c) => c.id === activeClub) || { id: activeClub, label: '' }) : null;
  const boatDefs = storedDefs && storedDefs.length > 0 ? storedDefs : activeClub ? getDefaultBoatDefs(activeClub, activeClubObj?.label) : [];
  const capabilities = getClubCapabilities(activeClubObj, boatDefs);
  const showAttendanceCount = Boolean(activeClubObj && 'showAttendanceCount' in activeClubObj ? activeClubObj.showAttendanceCount : false);
  const clubHist = activeClub ? (attendanceHistories[activeClub] || []) : [];
  const clubRedoHist = activeClub ? (attendanceRedoHistories?.[activeClub] || []) : [];
  const lastUndoLabel = clubHist.length > 0 ? clubHist[clubHist.length - 1].label : undefined;
  const lastRedoLabel = clubRedoHist.length > 0 ? clubRedoHist[clubRedoHist.length - 1].label : undefined;

  const handleUndo = () => {
    const label = undoAttendance();
    if (label) addNotification(`בוטלה פעולה אחרונה: ${label}`, 'INFO');
  };

  const handleRedo = () => {
    const label = redoAttendance();
    if (label) addNotification(`שוחזרה פעולה: ${label}`, 'INFO');
  };

  const handleQuickSaveNew = async (p: Person) => {
    if (activeClub) { await addPersonToClubCloud(activeClub, p); setIsAddingQuickly(false); }
  };

  const firstMeta = firstCheckedBucket ? CATEGORY_BUCKET_META[firstCheckedBucket.key] : null;

  return (
    <div className="surface-3d p-3 sm:p-5 rounded-3xl space-y-4">
      <SessionPollBar
        activeClub={activeClub || ''} polls={polls} activePoll={activePoll} summary={summary} people={displayPeople}
        presentIds={presentIds} linkedGroups={linkedGroupNames} availableGroups={availableGroups}
        mappings={mappings} syncCandidates={syncCandidates} isLoading={isPollLoading} error={pollError}
        onSelectPoll={setSelectedPollId} onLinkGroup={linkClubGroup} onApplyAttendance={applyPollAttendance}
        onLinkVoter={linkVoterToPerson} onAddGuest={addGuestFromVoter} onConfirmCandidate={confirmSyncCandidate}
        onImportRoster={importRosterMembers} onUpdatePersonRole={updateMemberRole} pollManage={pollManageActions}
        pendingReviewCount={pendingReviewPeople.length} onOpenQuickReview={() => setShowQuickReview(true)}
        onRetry={retryPolls}
      />
      <RoleStreakSuggestionsBanner suggestions={roleSuggestions} onAccept={acceptRoleSuggestion} onDismiss={dismissRoleSuggestion} />
      <VoteAlertsBanner alerts={voteAlerts} presentIds={presentIds} onTogglePerson={onToggle} onDismiss={dismissAlert} onClearAll={clearAlerts} />

      <AttendanceToolbar
        stats={stats} presentCount={presentIds.length} totalCount={displayPeople.length}
        sortBy={sortBy} search={search} canUndo={clubHist.length > 0} undoLabel={lastUndoLabel}
        canRedo={clubRedoHist.length > 0} redoLabel={lastRedoLabel} showSkipper={capabilities.usesSkippers}
        onSortChange={setSortBy} onSearchChange={setSearch} onAddQuick={() => setIsAddingQuickly(true)}
        onSelectAll={() => onBulkSelect(displayPeople.map((p) => p.id), 'בחירת כל המשתתפים')}
        onClearAll={() => onBulkSelect([], 'ניקוי כל הבחירות')} onUndo={handleUndo} onRedo={handleRedo}
      />

      {checkedPeople.length > 0 ? (
        <div className={`space-y-2 rounded-2xl p-2 sm:p-3 transition-colors duration-500 ${sectionFlash ? 'bg-sky-100 border border-sky-300' : 'border border-transparent'}`}>
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500 tabular-nums">
            <div className="flex items-center gap-2">
              <span>מסומנים להיום ({checkedPeople.length})</span>
              {sectionFlash && <span className="text-sky-700 font-extrabold">עודכן אוטומטית מהסקר</span>}
            </div>
            {firstCheckedBucket && firstMeta && (
              <div className="flex items-center gap-1.5 text-slate-700 font-extrabold">
                <span className={`w-2 h-2 rounded-full shrink-0 ${firstMeta.dotClass}`} aria-hidden="true" />
                <span>{firstMeta.title} ({firstCheckedBucket.items.length})</span>
              </div>
            )}
          </div>
          <AttendanceCategorySection
            people={checkedPeople} isPresent categoryOrder={categoryOrder} flashIds={flashIds}
            notInWhatsAppIds={notInWhatsAppIds} hideFirstHeader
            summary={summary} showSkipper={capabilities.usesSkippers} showAttendanceCount={showAttendanceCount}
            tagsPlaceholder={capabilities.tagsPlaceholder} canViewPhones={canViewPhones} canViewMedical={canViewMedical}
            onInspectContact={setInspectPerson} onToggle={onToggle} onQuickSave={updateMemberRole}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-4 text-center space-y-1">
          <div className="inline-flex items-center justify-center gap-2 text-sm font-extrabold text-slate-700">
            <CalendarClock size={16} className="text-slate-400 shrink-0" />
            <span>
              {!activePoll
                ? 'אין כרגע סקר עדכני לפעילות הקרובה'
                : 'עדיין לא נרשמו מגיעים לפעילות הקרובה'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {!activePoll
              ? 'הרשימה תיפתח אוטומטית כשייפתח סקר ומשתתפים יאשרו הגעה, או שניתן לפתוח אותה לסימון ידני.'
              : 'ברגע שמשתתף יסמן הגעה בסקר, הרשימה תיפתח כאן אוטומטית.'}
          </p>
        </div>
      )}

      {decliningPeople.length > 0 && (
        <div className="space-y-2">
          <button type="button" onClick={() => setShowDeclining((v) => !v)} className="w-full min-h-[40px] flex items-center gap-3 py-0.5 text-xs font-bold text-red-700 hover:text-red-900 group">
            <div className="h-px bg-red-100 flex-1 group-hover:bg-red-200" />
            <span className="flex items-center gap-1 whitespace-nowrap tabular-nums">
              {isDecliningVisible ? `הסתר לא מגיעים (${decliningPeople.length})` : `לא מגיעים (${decliningPeople.length})`}
              {isDecliningVisible ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
            <div className="h-px bg-red-100 flex-1 group-hover:bg-red-200" />
          </button>
          {isDecliningVisible && (
            <AttendanceCategorySection
              people={decliningPeople} isPresent={false} categoryOrder={categoryOrder} flashIds={flashIds}
              notInWhatsAppIds={notInWhatsAppIds}
              summary={summary} showSkipper={capabilities.usesSkippers} showAttendanceCount={showAttendanceCount}
              tagsPlaceholder={capabilities.tagsPlaceholder} canViewPhones={canViewPhones} canViewMedical={canViewMedical}
              onInspectContact={setInspectPerson} onToggle={onToggle} onQuickSave={updateMemberRole}
            />
          )}
        </div>
      )}

      {uncheckedPeople.length > 0 && (
        <div className="space-y-2">
          <button type="button" onClick={() => setShowUnchecked((v) => !v)} className="w-full min-h-[40px] flex items-center gap-3 py-0.5 text-xs font-bold text-slate-500 hover:text-slate-800 group">
            <div className="h-px bg-sky-100 flex-1 group-hover:bg-sky-200" />
            <span className="flex items-center gap-1 whitespace-nowrap tabular-nums">
              {checkedPeople.length === 0
                ? (isUncheckedVisible ? `הסתר משתתפי החוג (${uncheckedPeople.length})` : `הצג משתתפי החוג לסימון ידני (${uncheckedPeople.length})`)
                : (isUncheckedVisible ? `הסתר משתתפים שלא אישרו הגעה (${uncheckedPeople.length})` : `משתתפים שלא אישרו הגעה (${uncheckedPeople.length})`)}
              {isUncheckedVisible ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
            <div className="h-px bg-sky-100 flex-1 group-hover:bg-sky-200" />
          </button>
          {isUncheckedVisible && (
            <AttendanceCategorySection
              people={uncheckedPeople} isPresent={false} categoryOrder={categoryOrder} flashIds={flashIds}
              notInWhatsAppIds={notInWhatsAppIds}
              summary={summary} showSkipper={capabilities.usesSkippers} showAttendanceCount={showAttendanceCount}
              tagsPlaceholder={capabilities.tagsPlaceholder} canViewPhones={canViewPhones} canViewMedical={canViewMedical}
              onInspectContact={setInspectPerson} onToggle={onToggle} onQuickSave={updateMemberRole}
            />
          )}
        </div>
      )}

      <div className="pt-1 flex justify-end">
        <button
          onClick={onNext}
          disabled={presentIds.length === 0}
          className="w-full md:w-auto min-h-[48px] btn-3d-primary disabled:opacity-50 text-white px-8 py-2.5 rounded-2xl font-extrabold text-base flex items-center justify-center gap-2.5 whitespace-nowrap"
        >
          <span>הבא: ציוד ושיבוץ</span>
          <ArrowLeft size={20} />
        </button>
      </div>

      {linkedGroupNames.length === 0 && unmatchedPolls.length > 0 && (
        <UnmatchedPollsNotice
          clubId={activeClub || undefined}
          userId={user?.uid}
          unmatchedPolls={unmatchedPolls}
          onLinkGroup={linkClubGroup}
          pollManage={pollManageActions}
          compact
        />
      )}

      <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500">
        <MessageSquare size={13} className="text-emerald-600 shrink-0" />
        <span>סנכרון סקר וואטסאפ</span>
        <span aria-hidden="true">·</span>
        <Link to="/app/whatsapp" className="text-brand-600 hover:underline">מסך ניהול ומיפוי</Link>
      </div>

      <ParticipantContactSheet person={inspectPerson} canViewPhones={canViewPhones} canViewMedical={canViewMedical} onClose={() => setInspectPerson(null)} />
      {isAddingQuickly && <PersonEditorModal allPeople={displayPeople} boatDefinitions={boatDefs} onClose={() => setIsAddingQuickly(false)} onSave={handleQuickSaveNew} />}
      {showQuickReview && activeClub && (
        <QuickReviewModal
          clubId={activeClub}
          pendingPeople={pendingReviewPeople}
          allPeople={storePeople}
          mappings={mappings}
          capabilities={capabilities}
          updatedBy={user?.email || user?.uid}
          setPeople={setPeople}
          onNotify={addNotification}
          onClose={() => setShowQuickReview(false)}
        />
      )}
    </div>
  );
};
