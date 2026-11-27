import React from 'react';
import { ShipWheel } from 'lucide-react';
import { Person, Team } from '../../types';
import { computeNextClubSession } from '../../services/scheduleService';
import { Club } from '../../types';

interface PairingPrintViewProps {
  club?: Club;
  teams: Team[];
  boatLabels: Record<string, string>;
}

export const PairingPrintView: React.FC<PairingPrintViewProps> = ({ club, teams, boatLabels }) => {
  const upcoming = computeNextClubSession(club);
  const tStr = upcoming ? (upcoming.endTime ? `${upcoming.startTime}–${upcoming.endTime}` : upcoming.startTime) : '';

  return (
    <div className="hidden print:block space-y-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold">רשימת שיבוצים לאימון{club ? ` — ${club.label}` : ''}</h1>
        <p className="text-lg text-slate-600 mt-2">
          {upcoming ? `${upcoming.dayName}, ${upcoming.displayDate} · ${tStr}${upcoming.locationName ? ` · ${upcoming.locationName}` : ''}` : new Date().toLocaleDateString('he-IL')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {teams.map((team, idx) => (
          <div key={team.id} className="border-b border-slate-300 pb-2 break-inside-avoid page-break-inside-avoid">
            <div className="flex items-baseline gap-4 mb-2">
              <span className="text-xl font-bold">סירה {idx + 1}</span>
              <span className="text-sm px-2 py-1 bg-slate-100 rounded border">{boatLabels[team.boatType] || team.boatType}</span>
            </div>
            <div className="flex gap-4 pr-4">
              {team.members.map((m: Person) => (
                <div key={m.id} className="flex items-center gap-1">
                  <span className="text-lg font-medium">{m.name}</span>
                  {m.isSkipper && <ShipWheel size={14} className="text-black" />}
                </div>
              ))}
              {team.members.length === 0 && <span className="text-slate-400 italic">סירה ריקה</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 pt-4 border-t border-slate-400 text-center text-sm text-slate-500" dir="ltr">
        אתגרים · TeamPlaner
      </div>
    </div>
  );
};
