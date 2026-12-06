import React, { useEffect } from 'react';
import { HeartPulse, MessageCircle, Phone, ShieldAlert, X } from 'lucide-react';
import { Person, getRoleLabel } from '../../types';
import { WhatsAppAvatar } from '../whatsapp/WhatsAppAvatar';
import { getRealMedicalNotes } from '../../services/session/attendanceGrouping';

interface ParticipantContactSheetProps {
  person: Person | null;
  canViewPhones: boolean;
  canViewMedical: boolean;
  onClose: () => void;
}

const toWaHref = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) return `https://wa.me/972${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
};

export const ParticipantContactSheet: React.FC<ParticipantContactSheetProps> = ({
  person,
  canViewPhones,
  canViewMedical,
  onClose,
}) => {
  useEffect(() => {
    if (!person) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [person, onClose]);

  if (!person) return null;

  const phone = canViewPhones ? (person.phone || '').trim() : '';
  const medical = canViewMedical ? getRealMedicalNotes(person.notes) : '';

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`פרטי ${person.name}`}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 p-5 sm:p-6 space-y-5 safe-area-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden" aria-hidden="true" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <WhatsAppAvatar name={person.name} src={person.photoURL} sizeClass="w-12 h-12 text-base" />
            <div className="min-w-0 text-right">
              <h3 className="text-lg font-extrabold text-slate-900 truncate">{person.name}</h3>
              <p className="text-xs font-semibold text-slate-500">
                {getRoleLabel(person.role, person.gender)}
                {person.isSkipper ? ' · סקיפר' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center"
          >
            <X size={20} />
          </button>
        </div>

        {canViewPhones && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <Phone size={14} className="text-brand-600" />
              <span>טלפון ליצירת קשר</span>
            </div>
            {phone ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <a
                  href={`tel:${phone}`}
                  dir="ltr"
                  className="font-mono text-base font-bold text-slate-900 hover:text-brand-700"
                >
                  {phone}
                </a>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${phone}`}
                    className="min-h-[44px] px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Phone size={14} />
                    <span>התקשר</span>
                  </a>
                  <a
                    href={toWaHref(phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageCircle size={14} />
                    <span>וואטסאפ</span>
                  </a>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">לא הוזן מספר טלפון בפרופיל החבר.</p>
            )}
          </div>
        )}

        {canViewMedical && (
          <div className={`rounded-2xl border p-4 space-y-2 ${medical ? 'border-red-200 bg-red-50/75' : 'border-slate-200 bg-slate-50/80'}`}>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
              {medical ? (
                <ShieldAlert size={15} className="text-red-600" />
              ) : (
                <HeartPulse size={15} className="text-slate-400" />
              )}
              <span className={medical ? 'text-red-900' : ''}>צרכים רפואיים והערות מדריך</span>
            </div>
            <p className={`text-sm leading-relaxed whitespace-pre-wrap ${medical ? 'text-red-950 font-semibold' : 'text-slate-500'}`}>
              {medical || 'לא דווחו רגישויות או הערות רפואיות מיוחדות.'}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm"
        >
          סגור
        </button>
      </div>
    </div>
  );
};
