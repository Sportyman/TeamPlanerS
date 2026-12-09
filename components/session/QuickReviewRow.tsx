import React, { useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import { DefaultBoatTypes, Person, Role, getRoleLabel } from '../../types';
import { WhatsAppAvatar } from '../whatsapp/WhatsAppAvatar';
import { QuickReviewDraft } from '../../services/session/quickReviewService';
import { ClubCapabilities } from '../../services/clubCapabilitiesService';

interface QuickReviewRowProps {
  person: Person;
  draft: QuickReviewDraft;
  isEdited: boolean;
  capabilities: ClubCapabilities;
  disabled: boolean;
  onChangeDraft: (patch: Partial<QuickReviewDraft>) => void;
  onPreviewPhoto: () => void;
  onApproveSingle: () => void;
}

const getQuickReviewRoleBadgeStyle = (role: Role): string => {
  switch (role) {
    case Role.INSTRUCTOR:
      return 'border-cyan-200 bg-cyan-50 text-cyan-800';
    case Role.VOLUNTEER:
      return 'border-orange-200 bg-orange-50 text-orange-800';
    case Role.MEMBER:
      return 'border-sky-200 bg-sky-50 text-sky-800';
    case Role.GUEST:
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-800';
  }
};

export const QuickReviewRow: React.FC<QuickReviewRowProps> = ({
  person,
  draft,
  isEdited,
  capabilities,
  disabled,
  onChangeDraft,
  onPreviewPhoto,
  onApproveSingle,
}) => {
  const [editingName, setEditingName] = useState(false);

  const isDouble = draft.preferredBoatType === DefaultBoatTypes.DOUBLE;
  const isPrivate = draft.preferredBoatType === DefaultBoatTypes.PRIVATE;

  const toggleBoat = (target: string) => {
    onChangeDraft({ preferredBoatType: draft.preferredBoatType === target ? '' : target });
  };

  return (
    <div
      className={`px-2.5 py-1.5 rounded-xl border transition-colors space-y-1 ${
        isEdited ? 'border-brand-300 bg-brand-50/40' : 'border-slate-200 bg-white'
      }`}
    >
      {/* שורה 1: תמונה (לחיצה להגדלה), שם/מספר (לחיצה לעריכה), תפקיד וכפתור אישור */}
      <div className="flex items-center justify-between gap-1.5 h-7">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onPreviewPhoto}
            title="הגדל תמונת פרופיל"
            aria-label={`הגדל תמונת פרופיל של ${draft.name}`}
            className="rounded-full shrink-0 hover:ring-2 hover:ring-brand-400 transition-shadow cursor-zoom-in"
          >
            <WhatsAppAvatar name={draft.name || person.name} src={person.photoURL} sizeClass="w-6 h-6 text-[10px]" />
          </button>
          {editingName ? (
            <input
              type="text"
              autoFocus
              value={draft.name}
              onChange={(e) => onChangeDraft({ name: e.target.value })}
              onBlur={() => setEditingName(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') {
                  e.preventDefault();
                  setEditingName(false);
                }
              }}
              placeholder="הקלד שם..."
              className="flex-1 min-w-0 max-w-xs h-7 text-xs font-bold text-slate-900 bg-white border border-brand-400 rounded-md px-2 focus:outline-none focus:border-brand-600"
            />
          ) : (
            <button
              type="button"
              onClick={() => !disabled && setEditingName(true)}
              title={draft.name}
              className="flex items-center gap-1 min-w-0 text-right group"
            >
              <span className="text-[13px] font-bold text-slate-900 truncate group-hover:text-brand-700">
                {draft.name}
              </span>
              <Pencil size={11} className="text-slate-400 group-hover:text-brand-600 shrink-0" />
            </button>
          )}
          <select
            value={draft.role}
            disabled={disabled}
            aria-label={`תפקיד של ${draft.name}`}
            onChange={(e) => onChangeDraft({ role: e.target.value as Role })}
            className={`h-6 px-1 rounded-md border text-[11px] font-extrabold leading-tight shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-400 ${getQuickReviewRoleBadgeStyle(draft.role)}`}
          >
            {draft.role === Role.UNASSIGNED && <option value={Role.UNASSIGNED}>לא הוגדר</option>}
            <option value={Role.MEMBER}>{getRoleLabel(Role.MEMBER, person.gender)}</option>
            <option value={Role.VOLUNTEER}>{getRoleLabel(Role.VOLUNTEER, person.gender)}</option>
            <option value={Role.INSTRUCTOR}>{getRoleLabel(Role.INSTRUCTOR, person.gender)}</option>
            <option value={Role.GUEST}>{getRoleLabel(Role.GUEST, person.gender)}</option>
          </select>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={onApproveSingle}
          className="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-extrabold flex items-center gap-1 h-7 whitespace-nowrap shrink-0"
        >
          <Check size={12} />
          <span>אישור</span>
        </button>
      </div>

      {/* שורה 2: ק.זוגי, ק.פרטי ורמה */}
      <div className="flex items-center justify-between sm:justify-start gap-1.5 sm:gap-3 flex-nowrap h-6 pr-5 sm:pr-7">
        {capabilities.usesBoatPreference && (
          <div className="flex items-center gap-1 shrink-0">
            <label className={`flex items-center gap-1 px-1.5 h-6 rounded-md border text-[11px] font-bold cursor-pointer select-none ${
              isDouble ? 'bg-purple-50 border-purple-300 text-purple-900' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}>
              <input
                type="checkbox"
                checked={isDouble}
                onChange={() => toggleBoat(DefaultBoatTypes.DOUBLE)}
                disabled={disabled}
                className="w-3 h-3 rounded border-slate-300 text-purple-600"
              />
              <span>ק.זוגי</span>
            </label>
            <label className={`flex items-center gap-1 px-1.5 h-6 rounded-md border text-[11px] font-bold cursor-pointer select-none ${
              isPrivate ? 'bg-sky-50 border-sky-300 text-sky-900' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}>
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={() => toggleBoat(DefaultBoatTypes.PRIVATE)}
                disabled={disabled}
                className="w-3 h-3 rounded border-slate-300 text-sky-600"
              />
              <span>ק.פרטי</span>
            </label>
          </div>
        )}

        {capabilities.usesSkippers && (
          <label className={`flex items-center gap-1 px-1.5 h-6 rounded-md border text-[11px] font-bold cursor-pointer select-none shrink-0 ${
            draft.isSkipper ? 'bg-blue-50 border-blue-300 text-blue-900' : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}>
            <input
              type="checkbox"
              checked={draft.isSkipper}
              onChange={(e) => onChangeDraft({ isSkipper: e.target.checked })}
              disabled={disabled}
              className="w-3 h-3 rounded border-slate-300 text-blue-600"
            />
            <span>מפקד סירה</span>
          </label>
        )}

        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[11px] font-bold text-slate-500">רמה:</span>
          <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-md border border-slate-200" role="group" aria-label="רמת החותר">
            {[1, 2, 3, 4, 5].map((lvl) => (
              <button
                key={lvl}
                type="button"
                disabled={disabled}
                onClick={() => onChangeDraft({ rank: lvl })}
                title={`רמה ${lvl}`}
                className={`w-[21px] h-5 sm:w-6 sm:h-5 rounded text-[11px] font-extrabold transition-colors ${
                  draft.rank === lvl
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
