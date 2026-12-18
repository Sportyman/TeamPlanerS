import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bike, Calendar, Clock, Compass, LayoutGrid, List, MapPin, Mountain, Settings2, Ship, Waves } from 'lucide-react';
import { PendingMembershipEntry, ScopedClubEntry } from '../../services/auth/clubVisibilityService';
import { computeNextClubSession } from '../../services/scheduleService';
import { findClosestUpcomingClubId } from '../../services/homeUpcomingClub';
import { ManagementTier } from '../../types/rbac';
import { ClubEmblemTile } from './ClubEmblemTile';
import { buildClubPaletteMap, resolveClubVisualPalette } from '../../services/clubVisualPalette';

type ClubsViewMode = 'ICONS' | 'CARDS';
const VIEW_MODE_KEY = 'etgarim_clubs_view_mode';

const readInitialViewMode = (): ClubsViewMode => {
  try {
    return localStorage.getItem(VIEW_MODE_KEY) === 'CARDS' ? 'CARDS' : 'ICONS';
  } catch {
    return 'ICONS';
  }
};

interface ScopedClubsSectionProps {
  authorizedClubs: ScopedClubEntry[];
  pendingMemberships: PendingMembershipEntry[];
  isLoading?: boolean;
  onSelectClub: (clubId: string) => void;
  onOpenManage: (clubId: string) => void;
  onOpenStatus: () => void;
}

export const ScopedClubsSection: React.FC<ScopedClubsSectionProps> = ({
  authorizedClubs,
  pendingMemberships,
  isLoading = false,
  onSelectClub,
  onOpenManage,
  onOpenStatus,
}) => {
  const [viewMode, setViewMode] = useState<ClubsViewMode>(() => readInitialViewMode());
  const paletteMap = useMemo(() => buildClubPaletteMap(authorizedClubs.map((e) => e.club)), [authorizedClubs]);
  const closestClubId = useMemo(() => findClosestUpcomingClubId(authorizedClubs.map((e) => e.club)), [authorizedClubs]);

  const handleSetViewMode = (mode: ClubsViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {
      // Ignore storage failures
    }
  };

  if (isLoading) {
    return (
      <section className="space-y-4" aria-label="טוען פעילויות">
        <div className="h-6 w-40 rounded-lg bg-sky-100/80 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-[28px] tile-3d animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (authorizedClubs.length === 0 && pendingMemberships.length === 0) {
    return (
      <section className="surface-3d rounded-3xl p-6 sm:p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-sky-50 text-brand-600 flex items-center justify-center mx-auto">
          <Waves size={24} />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">אין עדיין חוגים פעילים בחשבון זה</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          הגישה לחוגים ניתנת דרך קישור הזמנה מרכז החוג או מינוי ממנהל אזור. אם קיבלת קישור הזמנה, פתח אותו כדי להצטרף.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {authorizedClubs.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">החוגים והפעילויות שלך</h2>
              <span className="text-xs font-bold text-slate-500 tabular-nums">{authorizedClubs.length}</span>
            </div>

            <div className="inline-flex items-center p-1 rounded-2xl surface-3d gap-1" role="group" aria-label="אופן תצוגת חוגים">
              <button type="button" onClick={() => handleSetViewMode('ICONS')} data-tooltip="הצגת החוגים ככרטיסי סמלים מהירים" aria-pressed={viewMode === 'ICONS'} className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${viewMode === 'ICONS' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                <LayoutGrid size={14} /><span>סמלים</span>
              </button>
              <button type="button" onClick={() => handleSetViewMode('CARDS')} data-tooltip="הצגת כרטיסים מפורטים כולל מועד, מיקום וגישה לניהול" aria-pressed={viewMode === 'CARDS'} className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${viewMode === 'CARDS' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                <List size={14} /><span>מפורט</span>
              </button>
            </div>
          </div>

          {viewMode === 'ICONS' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 sm:gap-5">
              {authorizedClubs.map((entry) => (
                <ClubEmblemTile
                  key={entry.club.id}
                  club={entry.club}
                  palette={paletteMap.get(entry.club.id)}
                  isNextUpcoming={entry.club.id === closestClubId}
                  onSelect={onSelectClub}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {authorizedClubs.map((entry) => {
                const upcoming = computeNextClubSession(entry.club);
                const visual = paletteMap.get(entry.club.id) || resolveClubVisualPalette(entry.club);
                const canManageClub = entry.tier >= ManagementTier.CLUB_COORDINATOR;
                const isNextUpcoming = entry.club.id === closestClubId;

                return (
                  <article key={entry.club.id} className={`surface-3d rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4 ${visual.cardBorderTop} ${isNextUpcoming ? 'ring-2 ring-sky-300/75 shadow-[0_0_24px_-4px_rgba(56,189,248,0.38)]' : ''}`}>
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-11 h-11 rounded-2xl bg-gradient-to-b ${visual.medallionBg} text-white ${visual.smallIconShadow} flex items-center justify-center shrink-0`}>
                            {visual.domain === 'SAILING' ? <Ship size={21} /> : visual.domain === 'CYCLING' ? <Bike size={21} /> : visual.domain === 'CLIMBING' ? <Mountain size={21} /> : visual.domain === 'NAVIGATION' ? <Compass size={21} /> : <Waves size={21} />}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">{entry.club.label}</h3>
                            <p className={`text-xs font-semibold truncate ${visual.roleTextClass}`}>
                              {entry.roleLabel}
                              {entry.scopeSummary && entry.tier >= ManagementTier.DOMAIN_COORDINATOR ? ` · ${entry.scopeSummary}` : ''}
                              {entry.isTemporary ? ' · מילוי מקום זמני' : ''}
                            </p>
                          </div>
                        </div>
                        {canManageClub && (
                          <button
                            type="button"
                            onClick={() => onOpenManage(entry.club.id)}
                            data-tooltip={`פתיחת מסך ניהול ${entry.club.label} (משתתפים, ציוד ולו״ז)`}
                            aria-label={`ניהול ${entry.club.label}`}
                            className="min-h-[44px] min-w-[44px] rounded-xl tile-3d text-slate-600 hover:text-brand-700 flex items-center justify-center shrink-0"
                          >
                            <Settings2 size={18} />
                          </button>
                        )}
                      </div>

                      {upcoming ? (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-600 tabular-nums">
                          <span className="flex items-center gap-1"><Calendar size={13} className={`${visual.roleTextClass} shrink-0`} /><span>{upcoming.dayName}, {upcoming.displayDate}</span></span>
                          <span className="flex items-center gap-1"><Clock size={13} className="text-slate-400 shrink-0" /><span>{upcoming.startTime}</span></span>
                          {upcoming.locationName && <span className="flex items-center gap-1"><MapPin size={13} className="text-emerald-600 shrink-0" /><span>{upcoming.locationName}</span></span>}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 font-medium">מועד פעילות ייקבע בהמשך</p>
                      )}
                    </div>

                    <button type="button" onClick={() => onSelectClub(entry.club.id)} data-tooltip={`כניסה לניהול האימון של ${entry.club.label}`} className={`w-full min-h-[48px] px-4 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap transition-all ${visual.ctaGradient}`}>
                      <span>פתח פעילות</span><ArrowLeft size={17} />
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {pendingMemberships.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-600 px-1">בקשות הממתינות לאישור</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingMemberships.map(({ club, roleLabel }) => (
              <div key={club.id} className="bg-amber-50/80 border border-amber-200 border-b-[4px] border-b-amber-300 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-900 truncate">{club.label}</div>
                  <div className="text-xs text-amber-800 font-semibold">{roleLabel} · ממתין לאישור מנהל</div>
                </div>
                <button type="button" onClick={onOpenStatus} className="min-h-[44px] px-3 rounded-xl tile-3d text-amber-900 font-bold text-xs whitespace-nowrap">
                  סטטוס
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
