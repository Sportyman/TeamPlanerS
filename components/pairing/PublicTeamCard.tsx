import React from 'react';
import { Gender, getRoleLabel, Role } from '../../types';
import { PublicShareTeam } from '../../services/share/sharePayloadSanitizer';
import { ClubTerminology, getGroupSizeLabel } from '../../services/clubTerminologyService';

interface PublicTeamCardProps {
  team: PublicShareTeam;
  index: number;
  equipmentLabel: string;
  terminology: ClubTerminology;
  isPublicSanitized: boolean;
}

const HEADER_TINTS = [
  { header: 'bg-sky-50/90 border-sky-200/80', badge: 'bg-sky-900 text-white' },
  { header: 'bg-teal-50/90 border-teal-200/80', badge: 'bg-teal-900 text-white' },
  { header: 'bg-indigo-50/90 border-indigo-200/80', badge: 'bg-indigo-900 text-white' },
  { header: 'bg-amber-50/90 border-amber-200/80', badge: 'bg-amber-900 text-white' },
  { header: 'bg-emerald-50/90 border-emerald-200/80', badge: 'bg-emerald-900 text-white' },
  { header: 'bg-rose-50/90 border-rose-200/80', badge: 'bg-rose-900 text-white' },
];

const getMemberRowClasses = (role: Role, hideRole: boolean): string => {
  if (hideRole) return 'bg-slate-50 border-slate-200/90';
  switch (role) {
    case Role.INSTRUCTOR: return 'bg-cyan-50/70 border-cyan-200/90';
    case Role.VOLUNTEER: return 'bg-orange-50/70 border-orange-200/90';
    case Role.GUEST: return 'bg-emerald-50/70 border-emerald-200/90';
    case Role.MEMBER: return 'bg-sky-50/70 border-sky-200/90';
    default: return 'bg-slate-50 border-slate-200/90';
  }
};

export const PublicTeamCard: React.FC<PublicTeamCardProps> = ({
  team, index, equipmentLabel, terminology, isPublicSanitized,
}) => {
  const palette = HEADER_TINTS[index % HEADER_TINTS.length];
  const sizeLabel = getGroupSizeLabel(team.members.length);
  const showEquipmentLabel = Boolean(equipmentLabel && equipmentLabel !== terminology.unitLabel);

  return (
    <section
      aria-label={`${terminology.unitLabel} ${index + 1}${sizeLabel ? `, ${sizeLabel}` : ''}`}
      className="rounded-2xl bg-white border border-slate-300 shadow-2xs overflow-hidden break-inside-avoid print:border-slate-400 print:shadow-none"
    >
      <div className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 ${palette.header} print:bg-slate-100 print:border-slate-300`}>
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-7 h-7 rounded-lg font-black text-sm tabular-nums flex items-center justify-center shrink-0 ${palette.badge} print:bg-slate-900 print:text-white`}>
            {index + 1}
          </span>
          <div className="flex items-baseline gap-1.5 min-w-0 truncate">
            <h2 className="font-extrabold text-slate-900 text-base leading-tight whitespace-nowrap">
              {terminology.unitLabel} {index + 1}
            </h2>
            {sizeLabel && (
              <>
                <span aria-hidden="true" className="text-slate-400 text-xs">·</span>
                <span className="text-xs font-extrabold text-slate-700 whitespace-nowrap">{sizeLabel}</span>
              </>
            )}
          </div>
        </div>
        {showEquipmentLabel && (
          <span className="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0">
            {equipmentLabel}
          </span>
        )}
      </div>

      <div className="p-2.5 flex flex-col gap-1.5">
        {team.members.length === 0 ? (
          <div className="px-3 py-2 text-slate-500 text-sm font-medium">{terminology.emptyUnitLabel}</div>
        ) : (
          team.members.map((member, mIdx) => {
            const hideRole = isPublicSanitized && (member.role === Role.MEMBER || member.role === Role.VOLUNTEER);
            return (
              <div
                key={mIdx}
                className={`px-3 py-1.5 min-h-[40px] rounded-xl border flex items-center justify-between gap-2.5 print:bg-white print:border-slate-300 ${getMemberRowClasses(member.role, hideRole)}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-white border border-slate-200/90 text-[11px] font-black text-slate-600 tabular-nums flex items-center justify-center shrink-0">
                    {mIdx + 1}
                  </span>
                  <span className="font-extrabold text-slate-950 text-[15px] sm:text-base leading-snug break-words">
                    {member.name}
                  </span>
                </div>
                {!hideRole && (
                  <span className="text-xs font-bold text-slate-600 whitespace-nowrap shrink-0">
                    {getRoleLabel(member.role, member.gender || Gender.MALE)}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
