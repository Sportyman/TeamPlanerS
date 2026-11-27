import React from 'react';
import { ExternalLink, Link as LinkIcon, Send, Share2, X } from 'lucide-react';

interface PairingShareModalProps {
  shareUrl: string | null;
  onClose: () => void;
  onCopy: () => void;
  onOpenInline: () => void;
}

export const PairingShareModal: React.FC<PairingShareModalProps> = ({
  shareUrl,
  onClose,
  onCopy,
  onOpenInline,
}) => {
  if (!shareUrl) return null;
  const waHref = `https://wa.me/?text=${encodeURIComponent(`היי! הנה שיבוצי האימון להיום:\n${shareUrl}`)}`;
  const tgHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent('היי! הנה שיבוצי האימון להיום:')}`;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-sm overflow-hidden border border-slate-200 safe-area-bottom" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="font-extrabold text-base text-slate-900">אפשרויות שיתוף</h3>
          <button type="button" onClick={onClose} aria-label="סגור" className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700">
            <X size={20} />
          </button>
        </div>
        <div className="p-3 space-y-1.5">
          <a href={waHref} target="_blank" rel="noopener noreferrer" onClick={onClose} className="w-full min-h-[48px] text-right px-4 py-3 hover:bg-slate-50 text-slate-800 font-bold text-sm flex items-center gap-3 rounded-2xl transition-colors">
            <span className="bg-emerald-100 p-2 rounded-full text-emerald-700"><Share2 size={18} /></span>
            <span>שלח בוואטסאפ</span>
          </a>
          <a href={tgHref} target="_blank" rel="noopener noreferrer" onClick={onClose} className="w-full min-h-[48px] text-right px-4 py-3 hover:bg-slate-50 text-slate-800 font-bold text-sm flex items-center gap-3 rounded-2xl transition-colors">
            <span className="bg-sky-100 p-2 rounded-full text-sky-700"><Send size={18} /></span>
            <span>שלח בטלגרם</span>
          </a>
          <button type="button" onClick={onCopy} className="w-full min-h-[48px] text-right px-4 py-3 hover:bg-slate-50 text-slate-800 font-bold text-sm flex items-center gap-3 rounded-2xl transition-colors">
            <span className="bg-sky-100 p-2 rounded-full text-brand-700"><LinkIcon size={18} /></span>
            <span>העתק קישור</span>
          </button>
          <button type="button" onClick={onOpenInline} className="w-full min-h-[48px] text-right px-4 py-3 hover:bg-slate-50 text-slate-800 font-bold text-sm flex items-center gap-3 rounded-2xl transition-colors">
            <span className="bg-slate-100 p-2 rounded-full text-slate-700"><ExternalLink size={18} /></span>
            <span>פתח מבט נקי בדף זה</span>
          </button>
        </div>
      </div>
    </div>
  );
};
