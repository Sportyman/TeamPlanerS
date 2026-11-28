import React, { useState } from 'react';
import { Check, FileText, Loader2 } from 'lucide-react';
import { exportFullDiagnosticLog } from '../../services/logging/diagnosticProbe';
import { useAppStore } from '../../store';

export const TempLogButton: React.FC = () => {
  const { addNotification } = useAppStore();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const handleExport = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { entriesCount } = await exportFullDiagnosticLog();
      setDone(true);
      addNotification(`קובץ הלוג המערכתי ירד (${entriesCount} רשומות)`, 'SUCCESS');
      window.setTimeout(() => setDone(false), 1800);
    } catch {
      addNotification('לא ניתן היה להפיק את קובץ הלוג', 'WARN');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={busy}
      data-screenshot-ignore="true"
      title="הורד לוג מערכתי זמני"
      aria-label="הורד לוג מערכתי זמני"
      className="min-h-[40px] px-2.5 rounded-xl border border-amber-200 bg-amber-50/90 hover:bg-amber-100 text-amber-800 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
    >
      {busy ? <Loader2 size={15} className="animate-spin" /> : done ? <Check size={15} className="text-emerald-600" /> : <FileText size={15} />}
      <span className="hidden sm:inline">{done ? 'הלוג ירד' : 'לוג מערכת'}</span>
    </button>
  );
};
