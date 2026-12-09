import React from 'react';
import { CleanEquipmentKind, CleanPairingItem } from '../../services/share/cleanViewGrouping';
import { ClubTerminology, getGroupSizeLabel } from '../../services/clubTerminologyService';

interface PublicTeamCardProps {
  item: CleanPairingItem;
  displayNumber: number;
  terminology: ClubTerminology;
}

const getEquipmentTextClass = (kind: CleanEquipmentKind): string => {
  switch (kind) {
    case 'SPECIAL': return 'text-teal-900 print:text-black';
    case 'PRIVATE': return 'text-indigo-900 print:text-black';
    case 'UNASSIGNED': return 'text-amber-800 print:text-slate-700';
    default: return 'text-slate-900 print:text-black';
  }
};

export const PublicTeamCard: React.FC<PublicTeamCardProps> = ({
  item,
  displayNumber,
  terminology,
}) => {
  const sizeLabel = getGroupSizeLabel(item.members.length);

  const outerClass = item.isSpecial
    ? 'border-teal-400/90 print:border-slate-700'
    : item.isUnassigned
    ? 'border-amber-300 print:border-slate-400'
    : 'border-slate-300 print:border-slate-500';

  const headerClass = item.isSpecial
    ? 'bg-teal-50/90 border-teal-200/90 print:bg-slate-100 print:border-slate-400'
    : item.isUnassigned
    ? 'bg-amber-50/80 border-amber-200/80 print:bg-slate-100 print:border-slate-300'
    : 'bg-slate-100/80 border-slate-200/90 print:bg-slate-100 print:border-slate-400';

  const badgeClass = item.isSpecial
    ? 'bg-teal-900 text-white print:bg-black'
    : item.isUnassigned
    ? 'bg-amber-700 text-white print:bg-slate-700'
    : 'bg-slate-900 text-white print:bg-black';

  return (
    <section
      aria-label={`ציוות ${displayNumber}${sizeLabel ? `, ${sizeLabel}` : ''}`}
      className={`rounded-2xl bg-white border-2 shadow-2xs overflow-hidden break-inside-avoid page-break-inside-avoid print:shadow-none ${outerClass}`}
    >
      <div className={`px-3.5 py-1.5 border-b flex items-center justify-between gap-2 ${headerClass}`}>
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-6 h-6 rounded-md text-xs font-black tabular-nums flex items-center justify-center shrink-0 ${badgeClass}`}
            aria-hidden="true"
          >
            {displayNumber}
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-slate-900 whitespace-nowrap">
            {sizeLabel ? `${sizeLabel} · ציוות ${displayNumber}` : `ציוות ${displayNumber}`}
          </span>
        </div>
        <span className="text-xs font-bold text-slate-600 whitespace-nowrap shrink-0 tabular-nums print:text-slate-800">
          {item.equipmentText}
        </span>
      </div>

      <div className="divide-y divide-slate-200/80 print:divide-slate-300">
        {item.members.length === 0 ? (
          <div className="px-3.5 py-2.5 text-sm font-medium text-slate-500">{terminology.emptyUnitLabel}</div>
        ) : (
          item.members.map((member, mIdx) => (
            <div
              key={mIdx}
              className="px-3.5 py-2 flex items-center justify-between gap-3 bg-white"
            >
              <span className="text-[15px] sm:text-base font-bold text-slate-950 leading-snug break-words min-w-0">
                {member.name}
              </span>
              <span
                className={`text-xs sm:text-sm font-black whitespace-nowrap shrink-0 ${getEquipmentTextClass(member.equipmentKind)}`}
              >
                {member.equipmentLabel}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
