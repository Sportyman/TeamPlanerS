import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, RotateCcw, ShieldAlert, Terminal } from 'lucide-react';
import { useAppStore } from '../../store';
import { CleanResetResult, resetAllParticipantsExceptSuperAdmins } from '../../services/auth/cleanResetService';
import { listResetBackups } from '../../services/auth/resetBackupService';
import { MAX_RESET_BACKUPS, SystemResetBackupMeta } from '../../services/auth/resetBackupStorage';
import { ResetBackupsList } from './ResetBackupsList';

const CONFIRM_WORD = 'איפוס';

export const CleanResetPanel: React.FC = () => {
  const { superAdmins, protectedAdmins, addNotification } = useAppStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [lastResult, setLastResult] = useState<CleanResetResult | null>(null);
  const [backups, setBackups] = useState<SystemResetBackupMeta[]>([]);
  const [loadingBackups, setLoadingBackups] = useState(false);

  const canConfirm = confirmText.trim() === CONFIRM_WORD && !isResetting;

  const refreshBackups = useCallback(async () => {
    setLoadingBackups(true);
    try {
      setBackups(await listResetBackups());
    } finally {
      setLoadingBackups(false);
    }
  }, []);

  useEffect(() => {
    if (isExpanded) {
      refreshBackups();
    }
  }, [isExpanded, refreshBackups]);

  const handleToggleAccordion = () => {
    setIsExpanded((prev) => {
      if (prev) {
        setConfirmOpen(false);
        setConfirmText('');
      }
      return !prev;
    });
  };

  const handleCleanReset = async () => {
    if (!canConfirm) return;
    setIsResetting(true);
    try {
      const res = await resetAllParticipantsExceptSuperAdmins([...superAdmins, ...protectedAdmins]);
      setLastResult(res);
      setConfirmOpen(false);
      setConfirmText('');
      await refreshBackups();
      addNotification(
        `גיבוי נוצר והאיפוס הושלם: נמחקו ${res.deletedMemberships} חברויות ו-${res.deletedWhatsAppDocs} רשומות וואטסאפ (נשמרו ${res.preservedAdmins} מנהלים)`,
        'SUCCESS'
      );
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : 'שגיאה בביצוע האיפוס מול השרת';
      addNotification(msg, 'WARN');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-slate-50/70 text-right overflow-hidden">
      <button
        type="button"
        onClick={handleToggleAccordion}
        aria-expanded={isExpanded}
        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-slate-500 hover:text-slate-700 hover:bg-slate-100/70 transition-colors"
      >
        <span className="flex items-center gap-2 text-xs font-bold">
          <ShieldAlert size={14} className="text-slate-400 shrink-0" />
          <span>אפשרויות מתקדמות — איפוס מערכת וגיבויים</span>
        </span>
        <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
          <span>{isExpanded ? 'הסתר' : 'פתח'}</span>
          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-3 border-t border-slate-200/80 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-slate-800">
                <RotateCcw size={15} className="text-rose-600 shrink-0" />
                <h3 className="text-sm font-extrabold">איפוס מערכת מלא (ניקוי מסד נתונים)</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                מוחק את כל המשתתפים, השיוכים, התארים (חבר/מתנדב/מדריך), סקרי העבר, ההצבעות וזיכרון הוואטסאפ, ושומר רק בעלים, מנהלים והגדרות חוגים.
                לפני כל איפוס נוצר אוטומטית גיבוי מלא (נשמרים עד {MAX_RESET_BACKUPS} גיבויים אחרונים, והישן ביותר נמחק אוטומטית).
              </p>
            </div>
            {!confirmOpen && (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-extrabold flex items-center gap-1.5 shrink-0 self-start sm:self-center"
              >
                <RotateCcw size={13} />
                <span>פתח איפוס מערכת</span>
              </button>
            )}
          </div>

          {confirmOpen && (
            <div className="p-4 rounded-2xl bg-white border border-rose-200 space-y-3.5">
              <div className="flex items-start gap-2.5 text-rose-900">
                <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-600" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <div className="font-extrabold">אישור איפוס מלא (עם גיבוי אוטומטי לפני המחיקה)</div>
                  <p className="text-rose-800">
                    המערכת תגבה אוטומטית את כל הנתונים לפני הניקוי (עד {MAX_RESET_BACKUPS} גיבויים נשמרים), ולאחר מכן תנקה את המשתתפים, ההצבעות וזיכרון הוואטסאפ.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  לאישור, הקלד את המילה <span className="font-black text-rose-700">{CONFIRM_WORD}</span>:
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder={CONFIRM_WORD}
                  disabled={isResetting}
                  className="w-full sm:w-64 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/30 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={() => {
                    setConfirmOpen(false);
                    setConfirmText('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
                >
                  ביטול
                </button>
                <button
                  type="button"
                  disabled={!canConfirm}
                  onClick={handleCleanReset}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-extrabold"
                >
                  {isResetting ? 'מגבה ומאפס מערכת...' : 'גבה ואפס מערכת'}
                </button>
              </div>
            </div>
          )}

          {lastResult && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5 text-xs text-emerald-950">
              <div className="flex items-center gap-2 font-extrabold text-emerald-800">
                <CheckCircle2 size={15} />
                <span>הגיבוי נשמר והאיפוס הסתיים בהצלחה</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-emerald-900 tabular-nums">
                <span>חברויות שנמחקו: {lastResult.deletedMemberships}</span>
                <span>וואטסאפ: {lastResult.deletedWhatsAppDocs}</span>
                <span>סקרים: {lastResult.deletedPolls}</span>
                <span>פרופילים שנוקו: {lastResult.deletedProfiles}</span>
                <span>מנהלים שנשמרו: {lastResult.preservedAdmins}</span>
              </div>
            </div>
          )}

          <ResetBackupsList
            backups={backups}
            loading={loadingBackups}
            onRestored={refreshBackups}
          />

          <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-2 text-[11px] text-amber-950 leading-relaxed">
            <Terminal size={14} className="text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">לאחר האיפוס (בוט וואטסאפ):</span>{' '}
              מחק את הקובץ <span className="font-mono font-bold" dir="ltr">local_cache.json</span> בשרת הבוט (ואת המסמך{' '}
              <span className="font-mono font-bold" dir="ltr">bot_metadata/cache_backup</span> במסוף Firebase) והפעל מחדש את הבוט.
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
