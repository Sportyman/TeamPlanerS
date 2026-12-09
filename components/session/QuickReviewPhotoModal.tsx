import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Person } from '../../types';
import { WhatsAppAvatar } from '../whatsapp/WhatsAppAvatar';

interface QuickReviewPhotoModalProps {
  person: Person;
  displayName: string;
  onClose: () => void;
}

export const QuickReviewPhotoModal: React.FC<QuickReviewPhotoModalProps> = ({
  person,
  displayName,
  onClose,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [person.id, person.photoURL]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const title = displayName || person.name;
  const hasPhoto = Boolean(person.photoURL) && !imgFailed;

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 w-full max-w-xs flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full flex items-center justify-between gap-2">
          <span className="text-sm font-black text-slate-900 truncate">{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור תצוגת תמונה"
            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        <div className="w-56 h-56 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
          {hasPhoto ? (
            <img
              src={person.photoURL}
              alt={title}
              className="w-full h-full object-cover"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <WhatsAppAvatar name={title} src={undefined} sizeClass="w-32 h-32 text-4xl" />
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
        >
          סגור תמונה
        </button>
      </div>
    </div>
  );
};
