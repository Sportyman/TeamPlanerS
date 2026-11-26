import React, { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { BoatTypeLabel, getRoleLabel, Role, TEAM_COLORS, BoatType, Gender } from '../types';
import { parsePublicShareEncodedPayload, PublicSharePayload, PublicShareTeam } from '../services/share/sharePayloadSanitizer';
import { fetchEphemeralShare } from '../services/share/ephemeralShareService';
import { Ship, Calendar, Clock, MapPin, AlertCircle, Printer, Loader2 } from 'lucide-react';

export const PublicPairingView: React.FC = () => {
  const location = useLocation();
  const { shareId } = useParams<{ shareId: string }>();
  const [teams, setTeams] = useState<PublicShareTeam[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [clubName, setClubName] = useState('');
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

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4" dir="rtl">
        <Loader2 className="w-10 h-10 text-brand-600 animate-spin mb-3" />
        <p className="text-slate-600 font-medium">טוען שיבוצי אימון...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir="rtl">
        <div className="bg-white p-8 rounded-xl shadow text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">שגיאה בטעינת הנתונים</h2>
          <p className="text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col" dir="rtl">
      <div className="flex-1 py-8 px-4 w-full max-w-3xl mx-auto space-y-8">
        <div className="flex justify-between items-center print:hidden">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 px-4 py-2 rounded-lg font-medium transition-colors shadow-sm"
          >
            <Printer size={18} /> הדפסה
          </button>
          {expiresAt && (
            <span className="text-xs text-slate-400">
              קישור זמני עד {new Date(expiresAt).toLocaleString('he-IL', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
            </span>
          )}
        </div>

        <div className="text-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100 print:shadow-none print:border-none">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-brand-100 text-brand-600 rounded-full mb-4 print:hidden">
            <Ship size={24} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">שיבוצי אימון{clubName ? ` — ${clubName}` : ''}</h1>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-2 text-sm font-semibold text-slate-600">
            <span className="flex items-center gap-1.5"><Calendar size={16} className="text-brand-600" /><span>{dateStr}</span></span>
            {timeStr && <span className="flex items-center gap-1.5"><Clock size={15} className="text-slate-400" /><span>{timeStr}</span></span>}
            {locationName && <span className="flex items-center gap-1.5"><MapPin size={15} className="text-emerald-600" /><span>{locationName}</span></span>}
          </div>
          {sessionNote && <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 mt-3 inline-block">{sessionNote}</p>}
        </div>

        <div className="space-y-4">
          {teams.map((team, idx) => {
            const colorClass = TEAM_COLORS[idx % TEAM_COLORS.length];
            const label = customLabels[team.boatType] || BoatTypeLabel[team.boatType as BoatType] || team.boatType;

            return (
              <div key={team.id || idx} className={`rounded-xl shadow-sm border-2 overflow-hidden break-inside-avoid print:shadow-none print:border-slate-300 ${colorClass}`}>
                <div className="bg-white/30 px-4 py-3 border-b border-slate-100/50 flex justify-between items-center print:bg-white print:border-slate-300">
                  <span className="font-bold text-slate-800 text-lg">סירה {idx + 1}</span>
                  <span className="text-xs bg-white/60 border border-slate-200/50 px-2 py-1 rounded text-slate-700 font-medium print:border-slate-400">
                    {label}
                  </span>
                </div>

                <div className="p-4">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {team.members.map((member, mIdx) => {
                      const hideDisabilityRole = isPublicSanitized && (member.role === Role.MEMBER || member.role === Role.VOLUNTEER);
                      return (
                        <div key={mIdx} className="flex-1 flex items-center gap-3 p-3 rounded-lg bg-white/60 border border-white/50 print:bg-white print:border-slate-200 shadow-sm">
                          <div className={`w-3 h-3 rounded-full print:print-color-adjust-exact ${
                            hideDisabilityRole ? 'bg-brand-400' :
                            member.role === Role.VOLUNTEER ? 'bg-orange-400' :
                            member.role === Role.GUEST ? 'bg-emerald-400' : 'bg-sky-400'
                          }`} />
                          <span className="font-bold text-slate-900 text-xl">{member.name}</span>
                          {!hideDisabilityRole && (
                            <span className="text-xs text-slate-500 mr-auto font-medium">
                              {getRoleLabel(member.role, member.gender || Gender.MALE)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                    {team.members.length === 0 && (
                      <div className="text-slate-400 text-sm italic p-2">סירה ריקה</div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="py-6 text-center text-xs text-slate-400 print:hidden mt-auto bg-slate-50" dir="ltr">
        Built by Shay Kalimi - @Shay.A.i
      </div>
    </div>
  );
};
