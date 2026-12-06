import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { BoatType, BoatTypeLabel } from '../types';
import { parsePublicShareEncodedPayload, PublicSharePayload, PublicShareTeam } from '../services/share/sharePayloadSanitizer';
import { fetchEphemeralShare } from '../services/share/ephemeralShareService';
import { resolveClubTerminology } from '../services/clubTerminologyService';
import { ClubDomainBadgeIcon } from './pairing/ClubDomainBadgeIcon';
import { PublicTeamCard } from './pairing/PublicTeamCard';
import { AlertCircle, Loader2, Printer } from 'lucide-react';

export const PublicPairingView: React.FC = () => {
  const location = useLocation();
  const { shareId } = useParams<{ shareId: string }>();
  const [teams, setTeams] = useState<PublicShareTeam[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [clubName, setClubName] = useState('');
  const [clubDomain, setClubDomain] = useState<string | undefined>(undefined);
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [locationName, setLocationName] = useState('');
  const [sessionNote, setSessionNote] = useState('');
  const [expiresAt, setExpiresAt] = useState<string | undefined>(undefined);
  const [isPublicSanitized, setIsPublicSanitized] = useState(false);
  const [customLabels, setCustomLabels] = useState<Record<string, string>>({ ...BoatTypeLabel });

  useEffect(() => {
    let cancelled = false;
    const applyPayload = (parsedData: PublicSharePayload) => {
      setTeams(parsedData.teams);
      setClubName(parsedData.clubName);
      setClubDomain(parsedData.clubDomain);
      setDateStr(parsedData.date);
      setTimeStr(parsedData.time);
      setLocationName(parsedData.location);
      setSessionNote(parsedData.note);
      setCustomLabels(parsedData.labels);
      setExpiresAt(parsedData.expiresAt);
      setIsPublicSanitized(Boolean(parsedData.sanitizedForPublic));
    };

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        if (shareId) {
          const payload = await fetchEphemeralShare(shareId);
          if (!cancelled) applyPayload(payload);
        } else {
          const params = new URLSearchParams(location.search);
          const data = params.get('data');
          if (!data) {
            if (!cancelled) setError('לא נמצאו נתוני שיבוץ בקישור.');
            return;
          }
          const parsedData = parsePublicShareEncodedPayload(data);
          if (!cancelled) applyPayload(parsedData);
        }
      } catch (err) {
        if (!cancelled) setError((err as Error)?.message || 'הקישור אינו תקין או פג תוקף.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [shareId, location.search]);

  const activeEquipLabels = useMemo(
    () => teams.map((t) => customLabels[t.boatType] || BoatTypeLabel[t.boatType as BoatType] || t.boatType).filter(Boolean),
    [teams, customLabels]
  );

  const terminology = useMemo(
    () => resolveClubTerminology({ id: '', label: clubName, domainId: clubDomain }, activeEquipLabels),
    [clubName, clubDomain, activeEquipLabels]
  );

  const totalMembers = useMemo(() => teams.reduce((sum, t) => sum + t.members.length, 0), [teams]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100/80 flex flex-col items-center justify-center p-4" dir="rtl">
        <Loader2 className="w-10 h-10 text-brand-600 animate-spin mb-3" />
        <p className="text-slate-700 font-bold">טוען שיבוצי אימון...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-100/80 flex items-center justify-center p-4" dir="rtl">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xs text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">שגיאה בטעינת הנתונים</h2>
          <p className="text-slate-600 font-medium">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col" dir="rtl">
      <div className="flex-1 py-5 sm:py-7 px-3.5 sm:px-6 w-full max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] flex items-center gap-2 bg-white text-slate-800 hover:bg-slate-50 border border-slate-300 px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap"
          >
            <Printer size={17} /> <span>הדפסה</span>
          </button>
          {expiresAt && (
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              קישור זמני עד {new Date(expiresAt).toLocaleString('he-IL', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
            </span>
          )}
        </div>

        <header className="bg-white px-5 py-4 sm:py-5 rounded-2xl border border-slate-300/90 shadow-2xs print:shadow-none print:border-slate-300 space-y-2.5">
          <div className="flex items-center gap-3.5">
            <ClubDomainBadgeIcon domain={terminology.domain} />
            <div className="min-w-0 flex-1">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight [text-wrap:balance]">
                שיבוצי אימון{clubName ? ` — ${clubName}` : ''}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs sm:text-sm font-semibold text-slate-600 tabular-nums">
                <span>{dateStr}</span>
                {timeStr && (<><span aria-hidden="true">·</span><span>{timeStr}</span></>)}
                {locationName && (<><span aria-hidden="true">·</span><span>{locationName}</span></>)}
              </div>
            </div>
          </div>
          {sessionNote && (
            <p className="text-xs sm:text-sm font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
              {sessionNote}
            </p>
          )}
          <div className="pt-1.5 border-t border-slate-100 text-xs font-bold text-slate-500 flex items-center gap-2 tabular-nums">
            <span>{teams.length} {terminology.unitPlural}</span>
            <span aria-hidden="true">·</span>
            <span>{totalMembers} משתתפים</span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
          {teams.map((team, idx) => {
            const equipLabel = customLabels[team.boatType] || BoatTypeLabel[team.boatType as BoatType] || team.boatType;
            return (
              <PublicTeamCard
                key={team.id || idx}
                team={team}
                index={idx}
                equipmentLabel={equipLabel}
                terminology={terminology}
                isPublicSanitized={isPublicSanitized}
              />
            );
          })}
        </div>
      </div>

      <footer className="py-5 text-center text-xs text-slate-400 print:hidden mt-auto" dir="ltr">
        Built by Shay Kalimi - @Shay.A.i
      </footer>
    </div>
  );
};
