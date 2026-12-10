import React, { useState } from 'react';
import { Archive, Cloud, Download, HardDrive, RotateCcw } from 'lucide-react';
import { useAppStore } from '../../store';
import { confirmAction } from '../../store/useConfirmStore';
import {
  downloadResetBackupJson,
  restoreFromResetBackup,
} from '../../services/auth/resetBackupService';
import { MAX_RESET_BACKUPS, SystemResetBackupMeta } from '../../services/auth/resetBackupStorage';

interface ResetBackupsListProps {
  backups: SystemResetBackupMeta[];
  loading: boolean;
  onRestored: () => void;
}

const formatBackupDate = (ms: number): string =>
  new Date(ms).toLocaleString('he-IL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const storageLabel = (storage: SystemResetBackupMeta['storage']): string => {
  if (storage === 'CLOUD_AND_LOCAL') return 'ענן + מקומי';
  if (storage === 'CLOUD') return 'ענן';
  return 'מקומי בדפדפן';
};

export const ResetBackupsList: React.FC<ResetBackupsListProps> = ({
  backups,
  loading,
  onRestored,
}) => {
  const addNotification = useAppStore((s) => s.addNotification);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleDownload = async (backup: SystemResetBackupMeta) => {
    setBusyId(backup.id);
    try {
      const ok = await downloadResetBackupJson(backup.id);
      if (!ok) addNotification('לא ניתן היה לטעון את קובץ הגיבוי להורדה', 'WARN');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (backup: SystemResetBackupMeta) => {
    const accepted = await confirmAction({
      title: 'שחזור מערכת מגיבוי',
      message: `לשחזר את נתוני המערכת מהגיבוי שנוצר בתאריך ${formatBackupDate(backup.createdAtMs)}? הרשומות הקיימות יעודכנו לפי הגיבוי.`,
      confirmLabel: 'שחזר גיבוי',
      cancelLabel: 'ביטול',
      tone: 'primary',
    });
    if (!accepted) return;

    setBusyId(backup.id);
    try {
      const res = await restoreFromResetBackup(backup.id);
      addNotification(
        `שחזור הגיבוי הושלם (${res.restoredDocs} רשומות שוחזרו). מומלץ לרענן את העמוד.`,
        'SUCCESS'
      );
      onRestored();
    } catch {
      addNotification('שגיאה בשחזור הגיבוי מול מסד הנתונים', 'WARN');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-extrabold text-slate-700">
          <Archive size={14} className="text-slate-500" />
          <span>גיבויים אחרונים (נשמרים עד {MAX_RESET_BACKUPS} גיבויים)</span>
        </div>
        <span className="text-[11px] text-slate-400">הישן ביותר נמחק אוטומטית</span>
      </div>

      {loading ? (
        <p className="text-xs text-slate-400 py-2">טוען רשימת גיבויים...</p>
      ) : backups.length === 0 ? (
        <p className="text-xs text-slate-400 py-1.5">
          טרם נוצר גיבוי. בכל איפוס מלא המערכת תיצור גיבוי אוטומטי לפני המחיקה.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {backups.map((b) => {
            const isBusy = busyId === b.id;
            return (
              <div key={b.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-800 tabular-nums">{formatBackupDate(b.createdAtMs)}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {b.storage === 'LOCAL' ? <HardDrive size={11} /> : <Cloud size={11} />}
                      {storageLabel(b.storage)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                    <span>חברויות: {b.counts?.memberships ?? 0}</span>
                    <span>פרופילים: {b.counts?.profiles ?? 0}</span>
                    <span>וואטסאפ: {b.counts?.whatsappMembers ?? 0}</span>
                    <span>חוגים: {b.counts?.clubs ?? 0}</span>
                    {b.createdByEmail && <span dir="ltr">{b.createdByEmail}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDownload(b)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50"
                  >
                    <Download size={12} />
                    <span>הורד JSON</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRestore(b)}
                    className="px-2.5 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-brand-700 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50"
                  >
                    <RotateCcw size={12} />
                    <span>{isBusy ? 'משחזר...' : 'שחזר'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
