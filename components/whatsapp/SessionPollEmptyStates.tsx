import React from 'react';
import { Link } from 'react-router-dom';
import { ClubID, Person, Role } from '../../types';
import { MatchCandidate, PollManageActions, WhatsAppMemberMapping } from '../../types/whatsapp';
import { WhatsAppRosterModal } from './WhatsAppRosterModal';
import { PollManageModal } from './PollManageModal';
import { WhatsAppLogoIcon } from './WhatsAppLogoIcon';
import { formatFirestoreErrorMessage } from '../../services/whatsapp/pollFormatting';
import { AlertCircle, Archive, ClipboardCheck, MessageSquare, RefreshCw } from 'lucide-react';

interface SessionPollEmptyStatesProps {
  isLoading: boolean;
  error: string | null;
  linkedGroups: string[];
  activeClub: ClubID;
  mappings: WhatsAppMemberMapping[];
  people: Person[];
  syncCandidates: MatchCandidate[];
  pollManage?: PollManageActions;
  pendingReviewCount?: number;
  showRosterModal: boolean;
  showManageModal: boolean;
  onRetry: () => void;
  onOpenRoster: () => void;
  onOpenManage: () => void;
  onOpenQuickReview?: () => void;
  onCloseRoster: () => void;
  onCloseManage: () => void;
  onConfirmCandidate: (c: MatchCandidate, role?: Role) => Promise<void>;
  onImportRoster: (entries: Array<{ mapping: WhatsAppMemberMapping; role: Role; isSkipper?: boolean }>) => Promise<number>;
  onUpdatePersonRole: (person: Person, role: Role, isSkipper?: boolean) => Promise<void>;
}

export const SessionPollEmptyStates: React.FC<SessionPollEmptyStatesProps> = ({
  isLoading, error, linkedGroups, activeClub, mappings, people, syncCandidates,
  pollManage, pendingReviewCount = 0, showRosterModal, showManageModal, onRetry, onOpenRoster, onOpenManage, onOpenQuickReview,
  onCloseRoster, onCloseManage, onConfirmCandidate, onImportRoster, onUpdatePersonRole,
}) => {
  if (isLoading) {
    return (
      <div className="border border-slate-200 rounded-2xl p-4 bg-white animate-pulse space-y-3">
        <div className="h-5 w-56 bg-slate-100 rounded" />
        <div className="h-4 w-80 bg-slate-100 rounded" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-red-200 bg-red-50/60 rounded-2xl p-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-2.5 text-sm text-red-900 min-w-0 flex-1">
          <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="font-bold">לא ניתן לטעון סקרי וואטסאפ כרגע. בדוק את הרשאות Firestore או החיבור.</div>
            <div className="text-xs text-red-700 font-mono mt-0.5 break-all" dir="ltr">{formatFirestoreErrorMessage(error)}</div>
          </div>
        </div>
        <button type="button" onClick={onRetry} className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-bold text-red-800 hover:bg-red-100 flex items-center gap-1.5 whitespace-nowrap shrink-0">
          <RefreshCw size={13} /> <span>נסה שוב</span>
        </button>
      </div>
    );
  }

  const hiddenCount = pollManage?.hiddenPolls.length || 0;
  const expiredCount = pollManage?.expiredPolls?.length || 0;
  const manageArchiveCount = hiddenCount + expiredCount;
  const unmatchedCount = pollManage?.unmatchedPolls.length || 0;
  const showQuickReview = Boolean(pendingReviewCount > 0 && onOpenQuickReview);
  const compactBtnBase = 'px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 min-h-[30px] sm:min-h-[32px] whitespace-nowrap transition-colors';

  return (
    <div className="space-y-3">
      <div className="border border-slate-200 rounded-2xl p-3.5 sm:p-4 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-sm text-slate-600 min-w-0 flex-1">
          <MessageSquare size={18} className="text-slate-400 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-0.5">
            <div className="leading-relaxed">אין כרגע סקרים מוצגים ({linkedGroups.join(', ')}).</div>
            <p className="text-xs text-slate-500 leading-relaxed">
              אם נפתח סקר חדש בוואטסאפ, לחץ על ״חפש סקרים״. אם גם אז הוא לא מופיע, בדוק שבוט הוואטסאפ מחובר ופעיל.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto md:max-w-[56%] shrink-0">
          <button
            type="button"
            onClick={onRetry}
            data-tooltip="בדיקה וטעינה מחדש של סקרים מקבוצת הוואטסאפ"
            className={`${compactBtnBase} border border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100`}
          >
            <RefreshCw size={12} className="shrink-0" />
            <span>חפש סקרים</span>
          </button>
          <button
            type="button"
            onClick={onOpenRoster}
            data-tooltip="ייבוא והתאמה של חברי קבוצת הוואטסאפ לרשימת החוג"
            title={`ייבוא מוואטסאפ (${mappings.length})`}
            aria-label={`ייבוא מוואטסאפ (${mappings.length})`}
            className={`${compactBtnBase} border border-slate-200 bg-white text-slate-700 hover:bg-slate-100`}
          >
            <WhatsAppLogoIcon size={14} />
            <span>ייבוא ({mappings.length})</span>
          </button>
          {linkedGroups.length === 0 && unmatchedCount > 0 && (
            <button
              type="button"
              onClick={onOpenManage}
              data-tooltip="צפייה בסקרים שהתקבלו מקבוצות וואטסאפ שעדיין לא משויכות לחוג"
              className={`${compactBtnBase} border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100`}
            >
              <MessageSquare size={12} className="shrink-0" />
              <span>קבוצות אחרות ({unmatchedCount})</span>
            </button>
          )}
          {manageArchiveCount > 0 && (
            <button
              type="button"
              onClick={onOpenManage}
              data-tooltip="צפייה, שחזור או מחיקה של סקרים קודמים ומוסתרים"
              className={`${compactBtnBase} border border-slate-200 bg-white text-slate-700 hover:bg-slate-100`}
            >
              <Archive size={12} className="shrink-0" />
              <span>{expiredCount > 0 ? `קודמים (${manageArchiveCount})` : `ארכיון (${hiddenCount})`}</span>
            </button>
          )}
          {showQuickReview && (
            <button
              type="button"
              onClick={onOpenQuickReview}
              data-tooltip="הגדרת תפקיד ורמה למשתתפים חדשים שהצטרפו מהוואטסאפ"
              className={`${compactBtnBase} border border-amber-300 bg-amber-50 font-extrabold text-amber-950 hover:bg-amber-100`}
            >
              <ClipboardCheck size={13} className="text-amber-700 shrink-0" />
              <span>דורשים הגדרה ({pendingReviewCount})</span>
            </button>
          )}
          <Link
            to="/app/whatsapp"
            data-tooltip="פתיחת מסך ניהול הוואטסאפ, סקרים והגדרות קבוצה"
            title="ניהול וואטסאפ"
            aria-label="ניהול וואטסאפ"
            className={`${compactBtnBase} border border-brand-200 bg-white text-brand-700 hover:bg-brand-50`}
          >
            <WhatsAppLogoIcon size={14} />
            <span>ניהול</span>
          </Link>
        </div>
      </div>
      {showRosterModal && (
        <WhatsAppRosterModal activeClub={activeClub} linkedGroups={linkedGroups} mappings={mappings} people={people} syncCandidates={syncCandidates} onConfirmCandidate={onConfirmCandidate} onImportEntries={onImportRoster} onUpdatePersonRole={onUpdatePersonRole} onClose={onCloseRoster} />
      )}
      {showManageModal && pollManage && <PollManageModal manage={pollManage} onClose={onCloseManage} />}
    </div>
  );
};
