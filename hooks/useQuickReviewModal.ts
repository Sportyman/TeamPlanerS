import { useCallback, useEffect, useMemo, useState } from 'react';
import { ClubID, Person } from '../types';
import { WhatsAppMemberMapping } from '../types/whatsapp';
import { confirmAction } from '../store/useConfirmStore';
import {
  QuickReviewDraft,
  QuickReviewUndoBatch,
  approveQuickReviewBatch,
  createInitialQuickReviewDraft,
  redoQuickReviewBatch,
  undoQuickReviewBatch,
} from '../services/session/quickReviewService';

interface UseQuickReviewModalParams {
  clubId: ClubID;
  pendingPeople: Person[];
  allPeople: Person[];
  mappings: WhatsAppMemberMapping[];
  updatedBy?: string;
  disableEscape?: boolean;
  setPeople: (next: Person[]) => void;
  onNotify: (msg: string, type?: 'INFO' | 'SUCCESS' | 'WARN') => void;
  onClose: () => void;
}

export const useQuickReviewModal = ({
  clubId,
  pendingPeople,
  allPeople,
  mappings,
  updatedBy,
  disableEscape = false,
  setPeople,
  onNotify,
  onClose,
}: UseQuickReviewModalParams) => {
  const [drafts, setDrafts] = useState<Record<string, QuickReviewDraft>>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [undoStack, setUndoStack] = useState<QuickReviewUndoBatch[]>([]);
  const [redoStack, setRedoStack] = useState<QuickReviewUndoBatch[]>([]);
  const [busy, setBusy] = useState(false);

  const hasUnsavedChanges = useMemo(
    () => Object.keys(drafts).length > 0 || selectedIds.size > 0,
    [drafts, selectedIds]
  );

  const requestClose = useCallback(async () => {
    if (busy) return;
    if (hasUnsavedChanges) {
      const ok = await confirmAction({
        title: 'סגירה ללא שמירה',
        message: 'סימנת או ערכת שינויים שעדיין לא נשמרו. לסגור בכל זאת ללא שמירה?',
        confirmLabel: 'סגור ללא שמירה',
        cancelLabel: 'חזור לעריכה',
        tone: 'danger',
      });
      if (!ok) return;
    }
    onClose();
  }, [busy, hasUnsavedChanges, onClose]);

  useEffect(() => {
    if (disableEscape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) void requestClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, disableEscape, requestClose]);

  useEffect(() => {
    const validIds = new Set(pendingPeople.map((p) => p.id));
    setSelectedIds((prev) => {
      const next = new Set(Array.from(prev).filter((id) => validIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [pendingPeople]);

  const getDraft = (person: Person): QuickReviewDraft =>
    drafts[person.id] || createInitialQuickReviewDraft(person);

  const updateDraft = (person: Person, patch: Partial<QuickReviewDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [person.id]: { ...(prev[person.id] || createInitialQuickReviewDraft(person)), ...patch },
    }));
    setSelectedIds((prev) => {
      if (prev.has(person.id)) return prev;
      const next = new Set(prev);
      next.add(person.id);
      return next;
    });
  };

  const approveTargets = async (targets: Person[], closeAfter = false): Promise<boolean> => {
    if (busy) return false;
    if (targets.length === 0) {
      if (closeAfter) onClose();
      return true;
    }
    setBusy(true);
    try {
      const entries = targets.map((person) => ({ person, draft: getDraft(person) }));
      const undoBatch = await approveQuickReviewBatch({
        clubId,
        entries,
        allPeople,
        mappings,
        updatedBy,
        setPeople,
      });
      setUndoStack((prev) => [...prev, undoBatch]);
      setRedoStack([]);
      setDrafts((prev) => {
        const next = { ...prev };
        targets.forEach((p) => delete next[p.id]);
        return next;
      });
      setSelectedIds((prev) => {
        const next = new Set(prev);
        targets.forEach((p) => next.delete(p.id));
        return next;
      });
      onNotify(
        targets.length === 1 ? `אושר והוגדר: ${undoBatch.label}` : `אושרו והוגדרו ${targets.length} משתתפים`,
        'SUCCESS'
      );
      if (closeAfter) onClose();
      return true;
    } catch {
      onNotify('שגיאה בשמירת ההגדרות בענן', 'WARN');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const undoLast = async () => {
    if (busy || undoStack.length === 0) return;
    const lastBatch = undoStack[undoStack.length - 1];
    setBusy(true);
    try {
      await undoQuickReviewBatch({ clubId, batch: lastBatch, allPeople, setPeople });
      setUndoStack((prev) => prev.slice(0, -1));
      setRedoStack((prev) => [...prev, lastBatch]);
      onNotify(`בוטל אישור אחרון (${lastBatch.label})`, 'INFO');
    } catch {
      onNotify('לא ניתן לבטל את הפעולה האחרונה כרגע', 'WARN');
    } finally {
      setBusy(false);
    }
  };

  const redoLast = async () => {
    if (busy || redoStack.length === 0) return;
    const batch = redoStack[redoStack.length - 1];
    setBusy(true);
    try {
      await redoQuickReviewBatch({ clubId, batch, allPeople, setPeople });
      setRedoStack((prev) => prev.slice(0, -1));
      setUndoStack((prev) => [...prev, batch]);
      onNotify(`שוחזר אישור (${batch.label})`, 'SUCCESS');
    } catch {
      onNotify('לא ניתן לבטל את הביטול כרגע', 'WARN');
    } finally {
      setBusy(false);
    }
  };

  const selectedTargets = useMemo(
    () => pendingPeople.filter((p) => selectedIds.has(p.id)),
    [pendingPeople, selectedIds]
  );

  return {
    selectedIds,
    selectedTargets,
    undoCount: undoStack.length,
    redoCount: redoStack.length,
    hasUnsavedChanges,
    busy,
    getDraft,
    updateDraft,
    approveTargets,
    undoLast,
    redoLast,
    requestClose,
  };
};
