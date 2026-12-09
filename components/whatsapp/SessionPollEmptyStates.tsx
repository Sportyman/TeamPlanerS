import React from 'react';
import { Link } from 'react-router-dom';
import { ClubID, Person, Role } from '../../types';
import { MatchCandidate, PollManageActions, WhatsAppMemberMapping } from '../../types/whatsapp';
import { GroupLinkSelect } from './GroupLinkSelect';
import { WhatsAppRosterModal } from './WhatsAppRosterModal';
import { PollManageModal } from './PollManageModal';
import { formatFirestoreErrorMessage } from '../../services/whatsapp/pollFormatting';
import { AlertCircle, Archive, ClipboardCheck, MessageSquare, RefreshCw, Settings2, Users } from 'lucide-react';

interface SessionPollEmptyStatesProps {
  isLoading: boolean;
  error: string | null;
  linkedGroups: string[];
  availableGroups: string[];
  activeClub: ClubID;
  mappings: WhatsAppMemberMapping[];
  people: Person[];
  syncCandidates: MatchCandidate[];
  pollManage?: PollManageActions;
  pendingReviewCount?: number;
  showRosterModal: boolean;
  showManageModal: boolean;
  onRetry: () => void;
  onLinkGroup: (groupName: string) => Promise<void>;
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
  isLoading, error, linkedGroups, availableGroups, activeClub, mappings, people, syncCandidates,
  pollManage, pendingReviewCount = 0, showRosterModal, showManageModal, onRetry, onLinkGroup, onOpenRoster, onOpenManage, onOpenQuickReview,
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
        <button type="button" onClick={onRetry} className="px-3 py-2 rounded-lg bg-white border border-red-200 text-xs font-bold text-red-800 hover:bg-red-100 flex items-center gap-1.5 whitespace-nowrap shrink-0">
          <RefreshCw size={14} /> <span>נסה שוב</span>
        </button>
      </div>
    );
  }

  if (linkedGroups.length === 0) {
    return (
      <div className="space-y-3">
        <div className="border border-amber-200 rounded-2xl p-4 bg-amber-50/60 space-y-2.5">
          <div className="flex items-center justify-between gap-3 flex-wrap text-xs">
            <div className="flex items-center gap-2 font-bold text-amber-900 min-w-0">
              <MessageSquare size={16} className="text-amber-700 shrink-0" />
              <span>כדי להציג סקרים וחברים רק עבור חוג זה, יש לשייך קבוצת וואטסאפ לחוג:</span>
            </div>
            <Link to="/app/whatsapp/pairing" className="text-brand-700 font-bold hover:underline flex items-center gap-1 whitespace-nowrap">
              <Settings2 size={13} /> <span>דף שיוך קבוצה</span>
            </Link>
          </div>
          {availableGroups.length > 0 ? (
            <GroupLinkSelect groups={availableGroups} onLink={onLinkGroup} />
          ) : (
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-xs text-amber-800">
                לא נמצאו עדיין קבוצות זמינות מהבוט. הפעל את הבוט ולחץ על ״בדוק שוב״.
              </p>
              <button type="button" onClick={onRetry} className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-bold text-amber-900 hover:bg-amber-100 flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <RefreshCw size={13} /> <span>בדוק שוב</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const hiddenCount = pollManage?.hiddenPolls.length || 0;
  const unmatchedCount = pollManage?.unmatchedPolls.length || 0;
  return (
    <div className="space-y-3">
      <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-sm text-slate-600 min-w-0 flex-1">
          <MessageSquare size={18} className="text-slate-400 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-0.5">
            <div className="leading-relaxed">אין כרגע סקרים מוצגים ({linkedGroups.join(', ')}).</div>
            <p className="text-xs text-slate-500 leading-relaxed">
              אם נפתח סקר חדש בוואטסאפ, לחץ על ״בדוק סקרים חדשים״. אם גם אז הוא לא מופיע, בדוק שבוט הוואטסאפ מחובר ופעיל.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button type="button" onClick={onRetry} className="px-3 py-1.5 rounded-lg border border-brand-200 bg-brand-50 text-xs font-bold text-brand-800 hover:bg-brand-100 flex items-center gap-1.5 whitespace-nowrap">
            <RefreshCw size={13} /> <span>בדוק סקרים חדשים</span>
          </button>
          {unmatchedCount > 0 && (
            <button type="button" onClick={onOpenManage} className="px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 flex items-center gap-1.5 whitespace-nowrap">
              <MessageSquare size={13} /> <span>סקרים מקבוצות אחרות ({unmatchedCount})</span>
            </button>
          )}
          {hiddenCount > 0 && (
            <button type="button" onClick={onOpenManage} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 whitespace-nowrap">
              <Archive size={13} /> <span>ארכיון ({hiddenCount})</span>
            </button>
          )}
          <button type="button" onClick={onOpenRoster} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 whitespace-nowrap">
            <Users size={13} /> <span>ייבוא מוואטסאפ ({mappings.length})</span>
          </button>
          {pendingReviewCount > 0 && onOpenQuickReview && (
            <button type="button" onClick={onOpenQuickReview} className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-xs font-extrabold text-amber-950 hover:bg-amber-100 flex items-center gap-1.5 whitespace-nowrap">
              <ClipboardCheck size={13} className="text-amber-700" /> <span>דורשים הגדרה ({pendingReviewCount})</span>
            </button>
          )}
          <Link to="/app/whatsapp" className="text-xs font-bold text-brand-700 hover:text-brand-800 flex items-center gap-1.5 whitespace-nowrap">
            <Settings2 size={14} /> <span>ניהול וואטסאפ</span>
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
