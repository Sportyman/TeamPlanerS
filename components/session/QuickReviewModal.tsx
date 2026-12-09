import React, { useState } from 'react';
import { CheckCheck, ClipboardCheck, Redo2, Undo2 } from 'lucide-react';
import { ClubID, Person } from '../../types';
import { WhatsAppMemberMapping } from '../../types/whatsapp';
import { ClubCapabilities } from '../../services/clubCapabilitiesService';
import { useQuickReviewModal } from '../../hooks/useQuickReviewModal';
import { QuickReviewRow } from './QuickReviewRow';
import { QuickReviewPhotoModal } from './QuickReviewPhotoModal';

interface QuickReviewModalProps {
  clubId: ClubID;
  pendingPeople: Person[];
  allPeople: Person[];
  mappings: WhatsAppMemberMapping[];
  capabilities: ClubCapabilities;
  updatedBy?: string;
  setPeople: (next: Person[]) => void;
  onNotify: (msg: string, type?: 'INFO' | 'SUCCESS' | 'WARN') => void;
  onClose: () => void;
}

export const QuickReviewModal: React.FC<QuickReviewModalProps> = ({
  clubId,
  pendingPeople,
  allPeople,
  mappings,
  capabilities,
  updatedBy,
  setPeople,
  onNotify,
  onClose,
}) => {
  const [previewPerson, setPreviewPerson] = useState<Person | null>(null);

  const {
    selectedIds,
    selectedTargets,
    undoCount,
    redoCount,
    busy,
    getDraft,
    updateDraft,
    approveTargets,
    undoLast,
    redoLast,
    requestClose,
  } = useQuickReviewModal({
    clubId,
    pendingPeople,
    allPeople,
    mappings,
    updatedBy,
    disableEscape: Boolean(previewPerson),
    setPeople,
    onNotify,
    onClose,
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={() => void requestClose()}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-3xl h-[84vh] max-h-[680px] min-h-[340px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3 sm:px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ClipboardCheck size={20} className="text-amber-600 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base font-black text-slate-900 truncate tabular-nums">
                הגדרה מהירה למשתתפים חדשים ({pendingPeople.length})
              </h3>
              <p className="text-xs text-slate-500">
                {capabilities.usesBoatPreference
                  ? 'בחר קייאק פרטי או קייאק זוגי ואת רמת החותר (1–5). ללא סימון המערכת משבצת לקיאק יחיד רגיל.'
                  : 'בחר את רמת החותר (1–5) ואשר לסיום הטיפול הראשוני.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
            <button
              type="button"
              disabled={busy || selectedTargets.length === 0}
              onClick={() => void approveTargets(selectedTargets)}
              title="מאשר את כל השורות שנערכו"
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold flex items-center gap-1.5 h-[34px] whitespace-nowrap tabular-nums"
            >
              <CheckCheck size={14} />
              <span>אישור הכל ({selectedTargets.length})</span>
            </button>
            <button
              type="button"
              disabled={busy || undoCount === 0}
              onClick={() => void undoLast()}
              className="px-2.5 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-amber-900 text-xs font-extrabold flex items-center gap-1 h-[34px] whitespace-nowrap tabular-nums"
            >
              <Undo2 size={14} />
              <span>{undoCount > 0 ? `ביטול (${undoCount})` : 'ביטול'}</span>
            </button>
            {redoCount > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void redoLast()}
                className="px-2.5 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-extrabold flex items-center gap-1 h-[34px] whitespace-nowrap"
              >
                <Redo2 size={14} />
                <span>בטל ביטול</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-2 sm:p-3 overflow-y-auto space-y-1.5 flex-1 bg-slate-50/40">
          {pendingPeople.length === 0 ? (
            <div className="py-12 text-center space-y-1">
              <div className="text-sm font-extrabold text-emerald-700">כל המשתתפים הוגדרו ואושרו!</div>
              <p className="text-xs text-slate-500">ניתן לסגור את החלון או ללחוץ ״ביטול״ כדי להחזיר משתתף לרשימה.</p>
            </div>
          ) : (
            pendingPeople.map((person) => (
              <QuickReviewRow
                key={person.id}
                person={person}
                draft={getDraft(person)}
                isEdited={selectedIds.has(person.id)}
                capabilities={capabilities}
                disabled={busy}
                onChangeDraft={(patch) => updateDraft(person, patch)}
                onPreviewPhoto={() => setPreviewPerson(person)}
                onApproveSingle={() => void approveTargets([person])}
              />
            ))
          )}
        </div>

        <div className="px-3 sm:px-4 h-[60px] shrink-0 border-t border-slate-200 bg-white flex items-center justify-between gap-2 flex-nowrap">
          <span className="text-xs text-slate-500 font-semibold truncate tabular-nums min-w-0">
            {selectedTargets.length > 0
              ? `נערכו ${selectedTargets.length} שורות לשמירה`
              : 'שינוי בשורה מסמן אותה לשמירה'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void requestClose()}
              disabled={busy}
              className="px-3.5 sm:px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 h-[38px] whitespace-nowrap"
            >
              סגור
            </button>
            <button
              type="button"
              disabled={busy || selectedTargets.length === 0}
              onClick={() => void approveTargets(selectedTargets, true)}
              className="px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold flex items-center gap-1.5 h-[38px] whitespace-nowrap tabular-nums"
            >
              <CheckCheck size={15} />
              <span>שמור וסגור ({selectedTargets.length})</span>
            </button>
          </div>
        </div>
      </div>

      {previewPerson && (
        <QuickReviewPhotoModal
          person={previewPerson}
          displayName={getDraft(previewPerson).name}
          onClose={() => setPreviewPerson(null)}
        />
      )}
    </div>
  );
};
