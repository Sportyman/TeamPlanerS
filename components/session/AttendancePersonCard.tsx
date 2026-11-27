import React, { useState } from 'react';
import { Person, Role, getRoleLabel } from '../../types';
import { PollIntent } from '../../types/whatsapp';
import { CheckCircle2, Circle, Edit2, HeartPulse, Phone, ShipWheel } from 'lucide-react';
import { WhatsAppAvatar } from '../whatsapp/WhatsAppAvatar';
import { AttendanceQuickEditForm } from './AttendanceQuickEditForm';
import { personRequiresDouble } from '../../services/pairingHelpers';

interface AttendancePersonCardProps {
  person: Person;
  isPresent: boolean;
  isLiveFlash?: boolean;
  pollStatus?: { intent: PollIntent; detectedTags?: string[]; updatedRecently?: boolean };
  showSkipper?: boolean;
  showAttendanceCount?: boolean;
  tagsPlaceholder?: string;
  canViewPhones?: boolean;
  canViewMedical?: boolean;
  onInspectContact?: (person: Person) => void;
  onToggle: (id: string) => void;
  onQuickSave: (person: Person, role: Role, isSkipper: boolean, tags: string[], preferredBoatType?: string) => Promise<void>;
}

export const AttendancePersonCard: React.FC<AttendancePersonCardProps> = ({
  person, isPresent, isLiveFlash = false, pollStatus, showSkipper = true, showAttendanceCount = false, tagsPlaceholder,
  canViewPhones = false, canViewMedical = false, onInspectContact, onToggle, onQuickSave,
}) => {
  const [editing, setEditing] = useState(false);

  const isUnassigned = person.role === Role.UNASSIGNED;
  const hasPhone = canViewPhones && Boolean(person.phone?.trim());
  const hasMedical = canViewMedical && Boolean(person.notes?.trim());
  const canOpenContact = Boolean(onInspectContact && (hasPhone || hasMedical));

  const getCardStyle = () => {
    const base = 'rounded-2xl border text-right transition-colors duration-200 shadow-xs p-3.5';
    if (isLiveFlash) return `${base} border-sky-400 bg-sky-100 text-slate-900`;
    if (!isPresent) {
      return isUnassigned ? `${base} border-amber-200 bg-amber-50/40 text-slate-700` : `${base} border-slate-200/90 bg-white text-slate-700`;
    }
    switch (person.role) {
      case Role.INSTRUCTOR: return `${base} border-cyan-300 bg-cyan-50/80 text-cyan-950`;
      case Role.VOLUNTEER: return `${base} border-orange-300 bg-orange-50/80 text-orange-950`;
      case Role.MEMBER: return `${base} border-sky-300 bg-sky-50/80 text-sky-950`;
      case Role.UNASSIGNED: return `${base} border-amber-400 bg-amber-50/90 text-amber-950`;
      default: return `${base} border-emerald-300 bg-emerald-50/80 text-emerald-950`;
    }
  };

  if (editing) {
    return (
      <AttendanceQuickEditForm
        person={person}
        showSkipper={showSkipper}
        tagsPlaceholder={tagsPlaceholder}
        onCancel={() => setEditing(false)}
        onSave={onQuickSave}
      />
    );
  }

  return (
    <div className={`${getCardStyle()} flex items-center justify-between gap-2`}>
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <WhatsAppAvatar name={person.name} src={person.photoURL} sizeClass="w-11 h-11 text-sm" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-base leading-tight truncate">{person.name}</span>
            {isUnassigned && <span className="text-amber-600 font-black text-base shrink-0">*</span>}
            {showSkipper && person.isSkipper && <ShipWheel size={15} className={isPresent ? 'text-brand-600 shrink-0' : 'text-slate-400 shrink-0'} />}
            {hasMedical && <span title="קיימות הערות רפואיות" className="text-red-600 shrink-0"><HeartPulse size={14} /></span>}
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-xs flex-wrap text-slate-600 tabular-nums">
            <span className={`font-bold ${isUnassigned ? 'text-amber-800' : ''}`}>
              {isUnassigned ? 'לא הוגדר תפקיד *' : getRoleLabel(person.role, person.gender)}
            </span>
            {showAttendanceCount && (person.attendanceCount || 0) > 0 && <span>· {person.attendanceCount} אימונים</span>}
            {!showSkipper && personRequiresDouble(person) && !(person.tags || []).some((t) => t.includes('זוגי')) && (
              <span className="text-purple-800 font-bold">· קיאק זוגי</span>
            )}
            {person.tags?.filter((t) => t !== 'קבוצת וואטסאפ').map((t) => <span key={t} className="text-slate-700">· {t}</span>)}
            {pollStatus && (
              <span className={`font-bold ${pollStatus.intent === 'ATTENDING' ? 'text-emerald-700' : pollStatus.intent === 'DECLINING' ? 'text-red-700' : 'text-amber-700'}`}>
                · {pollStatus.intent === 'ATTENDING' ? 'אישר בסקר' : pollStatus.intent === 'DECLINING' ? 'לא מגיע' : 'אולי'}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {canOpenContact && (
          <button
            type="button"
            onClick={() => onInspectContact?.(person)}
            className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors ${hasMedical ? 'text-red-600 hover:bg-red-100/70' : 'text-slate-500 hover:text-brand-700 hover:bg-white/80'}`}
            title="טלפון והערות רפואיות"
            aria-label={`פרטי קשר ורפואה עבור ${person.name}`}
          >
            {hasMedical ? <HeartPulse size={17} /> : <Phone size={16} />}
          </button>
        )}
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-brand-700 hover:bg-white/80 flex items-center justify-center transition-colors"
          title="עריכה מהירה"
          aria-label={`ערוך את ${person.name}`}
        >
          <Edit2 size={16} />
        </button>
        <button
          type="button"
          onClick={() => onToggle(person.id)}
          aria-pressed={isPresent}
          aria-label={isPresent ? `הסר סימון עבור ${person.name}` : `סמן הגעה עבור ${person.name}`}
          className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${isPresent ? 'bg-brand-100/80 hover:bg-brand-200/70 text-brand-700' : 'bg-slate-100/80 hover:bg-slate-200 text-slate-400 hover:text-slate-700'}`}
        >
          {isPresent ? <CheckCircle2 className="text-brand-600" size={24} /> : <Circle size={24} />}
        </button>
      </div>
    </div>
  );
};
