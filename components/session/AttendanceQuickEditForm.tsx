import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { DefaultBoatTypes, Person, Role, getRoleLabel } from '../../types';
import { WhatsAppAvatar } from '../whatsapp/WhatsAppAvatar';
import { personRequiresDouble } from '../../services/pairingHelpers';
import { filterVisiblePersonTags } from '../../services/session/attendanceGrouping';

interface AttendanceQuickEditFormProps {
  person: Person;
  showSkipper: boolean;
  tagsPlaceholder?: string;
  onCancel: () => void;
  onSave: (
    person: Person,
    role: Role,
    isSkipper: boolean,
    tags: string[],
    preferredBoatType?: string,
    nextName?: string
  ) => Promise<void>;
}

export const AttendanceQuickEditForm: React.FC<AttendanceQuickEditFormProps> = ({
  person, showSkipper, tagsPlaceholder, onCancel, onSave,
}) => {
  const [name, setName] = useState<string>(person.name);
  const [role, setRole] = useState<Role>(person.role);
  const [isSkipper, setIsSkipper] = useState<boolean>(Boolean(person.isSkipper));
  const [requiresDouble, setRequiresDouble] = useState<boolean>(personRequiresDouble(person));
  const [tagsText, setTagsText] = useState<string>(filterVisiblePersonTags(person.tags).join(', '));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let nextTags = tagsText.split(',').map((t) => t.trim()).filter(Boolean);
      let nextPref: string | undefined;
      if (!showSkipper) {
        if (requiresDouble) {
          nextPref = DefaultBoatTypes.DOUBLE;
        } else {
          nextTags = nextTags.filter((t) => !t.includes('קיאק זוגי') && !t.includes('קייאק זוגי') && !t.includes('זוגי'));
          if (person.preferredBoatType === DefaultBoatTypes.DOUBLE) nextPref = '';
        }
      }
      const trimmedName = name.trim();
      const nextName = trimmedName && trimmedName !== person.name ? trimmedName : undefined;
      await onSave(person, role, isSkipper, nextTags, nextPref, nextName);
      onCancel();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border-2 border-brand-400 bg-white p-3.5 space-y-2.5 shadow-md text-right">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <WhatsAppAvatar name={name.trim() || person.name} src={person.photoURL} sizeClass="w-8 h-8 text-xs shrink-0" />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="שם המשתתף..."
            aria-label="שם המשתתף"
            className="flex-1 min-w-0 min-h-[38px] text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-brand-500 focus:bg-white"
          />
        </div>
        <button type="button" onClick={onCancel} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 shrink-0" aria-label="סגור">
          <X size={16} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="w-full min-h-[40px] border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50 font-bold">
          <option value={Role.UNASSIGNED}>לא הוגדר *</option>
          <option value={Role.MEMBER}>{getRoleLabel(Role.MEMBER, person.gender)}</option>
          <option value={Role.VOLUNTEER}>{getRoleLabel(Role.VOLUNTEER, person.gender)}</option>
          <option value={Role.INSTRUCTOR}>{getRoleLabel(Role.INSTRUCTOR, person.gender)}</option>
          <option value={Role.GUEST}>{getRoleLabel(Role.GUEST, person.gender)}</option>
        </select>
        {showSkipper ? (
          <label className="flex items-center gap-1.5 min-h-[40px] px-2 py-1.5 border border-slate-200 rounded-lg bg-slate-50 cursor-pointer font-semibold">
            <input type="checkbox" checked={isSkipper} onChange={(e) => setIsSkipper(e.target.checked)} />
            <span>מפקד סירה</span>
          </label>
        ) : (
          <label className="flex items-center gap-1.5 min-h-[40px] px-2 py-1.5 border border-purple-200 rounded-lg bg-purple-50/70 cursor-pointer font-semibold text-purple-900">
            <input type="checkbox" checked={requiresDouble} onChange={(e) => setRequiresDouble(e.target.checked)} />
            <span>נדרש קיאק זוגי</span>
          </label>
        )}
      </div>
      <input type="text" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder={tagsPlaceholder || 'תגיות...'} className="w-full min-h-[40px] text-xs border border-slate-200 rounded-lg px-2.5 py-1.5" />
      <div className="flex justify-end gap-1.5">
        <button type="button" onClick={onCancel} className="min-h-[40px] px-3 text-xs text-slate-500 font-bold">ביטול</button>
        <button type="submit" disabled={saving} className="min-h-[40px] px-4 rounded-lg bg-brand-600 text-white text-xs font-bold flex items-center gap-1 hover:bg-brand-700">
          <Check size={13} /> <span>{saving ? 'שומר...' : 'שמור'}</span>
        </button>
      </div>
    </form>
  );
};
