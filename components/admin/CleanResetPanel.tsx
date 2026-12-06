import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Terminal } from 'lucide-react';
import { useAppStore } from '../../store';
import { CleanResetResult, resetAllParticipantsExceptSuperAdmins } from '../../services/auth/cleanResetService';

const CONFIRM_WORD = 'איפוס';

export const CleanResetPanel: React.FC = () => {
  const { superAdmins, protectedAdmins, addNotification } = useAppStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [lastResult, setLastResult] = useState<CleanResetResult | null>(null);

  const canConfirm = confirmText.trim() === CONFIRM_WORD && !isResetting;

  const handleCleanReset = async () => {
    if (!canConfirm) return;
    setIsResetting(true);
    try {
      const res = await resetAllParticipantsExceptSuperAdmins([...superAdmins, ...protectedAdmins]);
      setLastResult(res);
      setConfirmOpen(false);
      setConfirmText('');
      addNotification(
        `איפוס להשקה הושלם: נמחקו ${res.deletedMemberships} חברויות, ${res.deletedPolls} סקרים ו-${res.deletedWhatsAppDocs} רשומות וואטסאפ (נשמרו ${res.preservedAdmins} מנהלים ובעלים)`,
        'SUCCESS'
      );
    } catch {
      addNotification('שגיאה בביצוע האיפוס מול השרת', 'WARN');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <section className="rounded-3xl border border-rose-200 bg-rose-50/50 p-6 space-y-4 text-right">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-rose-900">
            <RotateCcw size={18} className="text-rose-600 shrink-0" />
            <h3 className="text-base font-black">איפוס נקי להשקה (ניקוי מסד נתונים)</h3>
          </div>
          <p className="text-xs text-rose-800/90 leading-relaxed max-w-2xl">
            מכין את האפליקציה כחדשה לחלוטין: מוחק את כל המשתתפים, השיוכים, התארים (חבר/מתנדב/מדריך), סקרי העבר, ההצבעות, ההזמנות וזיכרון הוואטסאפ.
            נשמרים <span className="font-bold">רק</span> הבעלים, המנהלים והרשאות הניהול, והגדרות החוגים והקבוצות. תמונות הפרופיל של המנהלים מנוקות כך שהסקר הבא ימשוך מידע עדכני מחדש.
          </p>
        </div>
        {!confirmOpen && (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-rose-300 bg-white hover:bg-rose-100 text-rose-800 text-xs font-black flex items-center gap-2 shrink-0 self-start sm:self-center"
          >
            <RotateCcw size={14} />
            <span>פתח איפוס להשקה</span>
          </button>
        )}
      </div>

      {confirmOpen && (
        <div className="p-4 rounded-2xl bg-white border border-rose-200 space-y-4">
          <div className="flex items-start gap-2.5 text-rose-900">
            <AlertTriangle size={18} className="shrink-0 mt-0.5 text-rose-600" />
            <div className="space-y-1.5 text-xs leading-relaxed">
              <div className="text-sm font-black">פעולה בלתי הפיכה — אישור איפוס מלא</div>
              <ul className="list-disc pr-4 space-y-1 text-rose-800">
                <li>יימחקו כל המשתתפים, תארי מתנדב/חבר/מדריך, סקרי עבר, הצבעות, קישורי הזמנה, ציוותים והתראות.</li>
                <li>יישמרו בעלים, מנהלי מערכת ומנהלי חוגים (הרשאות בלבד, ללא תואר בחוג עד הסקר הבא).</li>
                <li>יישמרו רשימת החוגים, לוחות הזמנים, המיקומים, הציוד ושיוך קבוצות הוואטסאפ.</li>
              </ul>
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
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-black"
            >
              {isResetting ? 'מנקה מסד נתונים...' : 'אפס מערכת להשקה נקייה'}
            </button>
          </div>
        </div>
      )}

      {lastResult && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2.5 text-xs text-emerald-950">
          <div className="flex items-center gap-2 font-black text-emerald-800">
            <CheckCircle2 size={16} />
            <span>האיפוס הסתיים בהצלחה</span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-emerald-900 tabular-nums">
            <span>חברויות שנמחקו: {lastResult.deletedMemberships}</span>
            <span>רשומות וואטסאפ: {lastResult.deletedWhatsAppDocs}</span>
            <span>סקרים: {lastResult.deletedPolls}</span>
            <span>הצבעות: {lastResult.deletedVotes}</span>
            <span>פרופילים שנוקו: {lastResult.deletedProfiles}</span>
            <span>מנהלים שנשמרו: {lastResult.preservedAdmins}</span>
          </div>
        </div>
      )}

      <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
        <Terminal size={15} className="text-amber-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-black">חשוב לאחר האיפוס (בוט וואטסאפ):</span>{' '}
          מחק את הקובץ <span className="font-mono font-bold" dir="ltr">local_cache.json</span> בשרת הבוט (ואת המסמך{' '}
          <span className="font-mono font-bold" dir="ltr">bot_metadata/cache_backup</span> במסוף Firebase) והפעל מחדש את הבוט, כדי שימשוך מחדש את כל חברי הקבוצות ותמונות הפרופיל.
        </div>
      </div>
    </section>
  );
};
