import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { BoatType, BoatTypeLabel } from '../types';
import { PublicSharePayload } from '../services/share/sharePayloadSanitizer';
import { fetchEphemeralShare } from '../services/share/ephemeralShareService';
import { resolveClubTerminology } from '../services/clubTerminologyService';
import { buildCleanViewData } from '../services/share/cleanViewGrouping';
import { hasManagementHomeAccess } from '../services/auth/clubVisibilityService';
import { useAppStore } from '../store';
import { PublicShareHeader } from './pairing/PublicShareHeader';
import { PublicTeamCard } from './pairing/PublicTeamCard';
import { AlertCircle, Home, Loader2 } from 'lucide-react';

export const PublicPairingView: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { shareId } = useParams<{ shareId: string }>();
  const { user, userProfile, memberships, accessGrants, clubs, isLoadingResources } = useAppStore();
  const [payload, setPayload] = useState<PublicSharePayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const canReturnHome = useMemo(() => {
    if (!user || isLoadingResources) return false;
    return hasManagementHomeAccess({
      userEmail: user.email,
      isSuperAdmin: Boolean(user.isAdmin),
      isOwner: Boolean(user.isOwner),
      memberships,
      accessGrants,
      clubs,
      userProfile,
    });
  }, [user, isLoadingResources, memberships, accessGrants, clubs, userProfile]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        if (shareId) {
          const data = await fetchEphemeralShare(shareId);
          if (!cancelled) setPayload(data);
        } else {
          const hasLegacyData = new URLSearchParams(location.search).has('data');
          if (!cancelled) {
            setError(
              hasLegacyData
                ? 'קישור השיתוף הישן פג תוקף ואינו נתמך עוד מטעמי פרטיות ואבטחה. יש לבקש מהמדריך קישור שיתוף חדש מהלוח.'
                : 'לא נמצאו נתוני שיבוץ בקישור.'
            );
          }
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

  const teams = payload?.teams || [];
  const customLabels = payload?.labels || BoatTypeLabel;

  const activeEquipLabels = useMemo(
    () => teams.map((t) => customLabels[t.boatType] || BoatTypeLabel[t.boatType as BoatType] || t.boatType).filter(Boolean),
    [teams, customLabels]
  );

  const terminology = useMemo(
    () => resolveClubTerminology({ id: '', label: payload?.clubName || '', domainId: payload?.clubDomain }, activeEquipLabels),
    [payload?.clubName, payload?.clubDomain, activeEquipLabels]
  );

  const cleanData = useMemo(
    () => buildCleanViewData(teams, customLabels, terminology.domain),
    [teams, customLabels, terminology.domain]
  );
  const hasBothSections = cleanData.specialPairings.length > 0 && cleanData.regularPairings.length > 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100/80 flex flex-col items-center justify-center p-4" dir="rtl">
        <Loader2 className="w-10 h-10 text-brand-600 animate-spin mb-3" />
        <p className="text-slate-700 font-bold">טוען שיבוצי אימון...</p>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="min-h-screen bg-slate-100/80 flex items-center justify-center p-4" dir="rtl">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xs text-center max-w-md space-y-3">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-xl font-extrabold text-slate-900">שגיאה בטעינת הנתונים</h2>
          <p className="text-slate-600 font-medium">{error || 'לא נמצאו נתוני שיבוץ.'}</p>
          {canReturnHome && (
            <button type="button" onClick={() => navigate('/')} className="min-h-[42px] inline-flex items-center gap-2 bg-slate-900 text-white px-4 rounded-xl text-sm font-bold">
              <Home size={16} /> <span>דף הבית</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col" dir="rtl">
      <div className="flex-1 py-5 sm:py-7 px-3.5 sm:px-6 w-full max-w-3xl mx-auto space-y-4">
        <PublicShareHeader
          payload={payload}
          terminology={terminology}
          cleanData={cleanData}
          canReturnHome={canReturnHome}
          onReturnHome={() => navigate('/')}
        />

        {cleanData.specialPairings.length > 0 && (
          <div className="space-y-2.5">
            {hasBothSections && (
              <div className="flex items-center justify-between px-1 text-xs font-extrabold text-teal-900">
                <span>ציוותים מיוחדים</span>
                <span className="tabular-nums text-teal-700">{cleanData.specialPairings.length}</span>
              </div>
            )}
            <div className="space-y-3">
              {cleanData.specialPairings.map((item, idx) => (
                <PublicTeamCard key={item.id} item={item} displayNumber={idx + 1} terminology={terminology} />
              ))}
            </div>
          </div>
        )}

        {cleanData.regularPairings.length > 0 && (
          <div className="space-y-2.5">
            {hasBothSections && (
              <div className="flex items-center justify-between px-1 pt-1 text-xs font-extrabold text-slate-600">
                <span>ציוותים</span>
                <span className="tabular-nums text-slate-500">{cleanData.regularPairings.length}</span>
              </div>
            )}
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
      </div>

      <footer className="py-5 text-center text-xs text-slate-400 print:hidden mt-auto" dir="ltr">
        Built by Shay Kalimi - @Shay.A.i
      </footer>
    </div>
  );
};
