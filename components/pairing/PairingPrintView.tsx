import React from 'react';
import { ShipWheel } from 'lucide-react';
import { Club, Person, Team } from '../../types';
import { computeNextClubSession } from '../../services/scheduleService';
import { resolveClubTerminology, getGroupSizeLabel } from '../../services/clubTerminologyService';
import { getClubCapabilities } from '../../services/clubCapabilitiesService';

interface PairingPrintViewProps {
  club?: Club;
  teams: Team[];
  boatLabels: Record<string, string>;
}

export const PairingPrintView: React.FC<PairingPrintViewProps> = ({ club, teams, boatLabels }) => {
  const upcoming = computeNextClubSession(club);
  const tStr = upcoming ? (upcoming.endTime ? `${upcoming.startTime}–${upcoming.endTime}` : upcoming.startTime) : '';
  const activeLabels = teams.map((t) => boatLabels[t.boatType] || t.boatType).filter(Boolean);
  const terminology = resolveClubTerminology(club, activeLabels);
  const { usesSkippers } = getClubCapabilities(club);

  return (
    <div className="hidden print:block space-y-6">
      <div className="text-center mb-6">
        <h1 className="text-3xl font-bold">רשימת שיבוצים לאימון{club ? ` — ${club.label}` : ''}</h1>
        <p className="text-lg text-slate-600 mt-1.5">
          {upcoming ? `${upcoming.dayName}, ${upcoming.displayDate} · ${tStr}${upcoming.locationName ? ` · ${upcoming.locationName}` : ''}` : new Date().toLocaleDateString('he-IL')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {teams.map((team, idx) => {
          const equipLabel = boatLabels[team.boatType] || team.boatType;
          const sizeLabel = getGroupSizeLabel(team.members.length);
          return (
            <div key={team.id} className="border-b border-slate-300 pb-2.5 break-inside-avoid page-break-inside-avoid">
              <div className="flex items-baseline gap-2.5 mb-1.5">
                <span className="text-xl font-bold">{terminology.unitLabel} {idx + 1}</span>
                {sizeLabel && <span className="text-sm font-semibold text-slate-600">· {sizeLabel}</span>}
                {equipLabel && equipLabel !== terminology.unitLabel && (
                  <span className="text-xs px-2 py-0.5 bg-slate-100 rounded border border-slate-300">{equipLabel}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 pr-4">
                {team.members.map((m: Person) => (
                  <div key={m.id} className="flex items-center gap-1">
                    <span className="text-lg font-medium">{m.name}</span>
                    {usesSkippers && m.isSkipper && <ShipWheel size={14} className="text-black" />}
                  </div>
                ))}
                {team.members.length === 0 && <span className="text-slate-400 italic">{terminology.emptyUnitLabel}</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 pt-4 border-t border-slate-400 text-center text-sm text-slate-500" dir="ltr">
        אתגרים · TeamPlaner
      </div>
    </div>
  );
};
