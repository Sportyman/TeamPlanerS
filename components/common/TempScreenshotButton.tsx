import React, { useState } from 'react';
import { Camera, Check, Loader2 } from 'lucide-react';
import { captureScreenToPng } from '../../services/tempScreenshotService';
import { useAppStore } from '../../store';

export const TempScreenshotButton: React.FC = () => {
  const { addNotification } = useAppStore();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const handleCapture = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await captureScreenToPng();
      setDone(true);
      addNotification('צילום המסך נשמר למכשיר', 'SUCCESS');
      window.setTimeout(() => setDone(false), 1800);
    } catch {
      addNotification('לא ניתן היה להפיק צילום מסך בדפדפן זה', 'WARN');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCapture}
      disabled={busy}
      data-screenshot-ignore="true"
      title="צילום מסך זמני"
      aria-label="צילום מסך זמני"
      className="min-h-[40px] px-2.5 rounded-xl border border-sky-200 bg-sky-50/90 hover:bg-sky-100 text-brand-700 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
    >
      {busy ? <Loader2 size={15} className="animate-spin" /> : done ? <Check size={15} className="text-emerald-600" /> : <Camera size={15} />}
      <span className="hidden sm:inline">{done ? 'נשמר' : 'צילום מסך'}</span>
    </button>
  );
};
