import React from 'react';
import { Club, Team } from '../../types';
import { computeNextClubSession } from '../../services/scheduleService';
import { resolveClubTerminology } from '../../services/clubTerminologyService';
import { buildCleanViewData } from '../../services/share/cleanViewGrouping';
import { PublicShareTeam } from '../../services/share/sharePayloadSanitizer';
import { PublicTeamCard } from './PublicTeamCard';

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

  const shareLikeTeams: PublicShareTeam[] = teams.map((t) => ({
    id: t.id,
    boatType: t.boatType,
    boatCount: t.boatCount,
    buddyGroup: t.buddyGroup,
    members: t.members.map((m) => ({ name: m.name, role: m.role, gender: m.gender })),
  }));
  const cleanData = buildCleanViewData(shareLikeTeams, boatLabels, terminology.domain);
  const hasBothSections = cleanData.specialPairings.length > 0 && cleanData.regularPairings.length > 0;

  return (
    <div className="hidden print:block space-y-4">
      <div className="text-center border-b-2 border-slate-400 pb-3">
        <h1 className="text-2xl font-black text-black">שיבוצי אימון{club ? ` — ${club.label}` : ''}</h1>
        <p className="text-sm font-semibold text-slate-700 mt-1">
          {upcoming ? `${upcoming.dayName}, ${upcoming.displayDate} · ${tStr}${upcoming.locationName ? ` · ${upcoming.locationName}` : ''}` : new Date().toLocaleDateString('he-IL')}
        </p>
        {cleanData.equipmentTotals.length > 0 && (
          <p className="text-sm font-extrabold text-black mt-2 tabular-nums">
            ציוד נדרש: {cleanData.equipmentTotals.map((eq) => `${eq.count} ${eq.label}`).join(' · ')} ({cleanData.totalMembers} משתתפים)
          </p>
        )}
      </div>

      {cleanData.specialPairings.length > 0 && (
        <div className="space-y-2.5">
          {hasBothSections && <div className="text-xs font-black text-black">ציוותים מיוחדים</div>}
          <div className="space-y-3">
            {cleanData.specialPairings.map((item, idx) => (
              <PublicTeamCard key={item.id} item={item} displayNumber={idx + 1} terminology={terminology} />
            ))}
          </div>
        </div>
      )}

      {cleanData.regularPairings.length > 0 && (
        <div className="space-y-2.5">
          {hasBothSections && <div className="text-xs font-black text-black pt-1">ציוותים</div>}
          <div className="space-y-3">
            {cleanData.regularPairings.map((item, idx) => (
              <PublicTeamCard
                key={item.id}
                item={item}
                displayNumber={cleanData.specialPairings.length + idx + 1}
                terminology={terminology}
              />
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 pt-3 border-t border-slate-300 text-center text-xs text-slate-500" dir="ltr">
        אתגרים · TeamPlaner
      </div>
    </div>
  );
};
