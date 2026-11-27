import React from 'react';
import { ArrowLeft, Calendar, Clock, MapPin, Settings2, Ship, Waves } from 'lucide-react';
import { PendingMembershipEntry, ScopedClubEntry } from '../../services/auth/clubVisibilityService';
import { computeNextClubSession } from '../../services/scheduleService';
import { ManagementTier } from '../../types/rbac';

interface ScopedClubsSectionProps {
  authorizedClubs: ScopedClubEntry[];
  pendingMemberships: PendingMembershipEntry[];
  onSelectClub: (clubId: string) => void;
  onOpenManage: (clubId: string) => void;
  onOpenStatus: () => void;
}

export const ScopedClubsSection: React.FC<ScopedClubsSectionProps> = ({
  authorizedClubs,
  pendingMemberships,
  onSelectClub,
  onOpenManage,
  onOpenStatus,
}) => {
  if (authorizedClubs.length === 0 && pendingMemberships.length === 0) {
    return (
      <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 text-center space-y-3 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-sky-50 text-brand-600 flex items-center justify-center mx-auto">
          <Waves size={24} />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">אין עדיין חוגים פעילים בחשבון זה</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          הגישה לחוגים ניתנת דרך קישור הזמנה מרכז החוג או מינוי ממנהל אזור. אם כבר קיבלת קישור הזמנה, פתח אותו ישירות כדי להצטרף.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {authorizedClubs.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-lg font-extrabold text-slate-900">החוגים והפעילויות שלך</h2>
            <span className="text-xs font-bold text-slate-500 tabular-nums">{authorizedClubs.length} מורשים</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {authorizedClubs.map((entry) => {
              const upcoming = computeNextClubSession(entry.club);
              const isSailing = entry.club.id === 'SAILING' || entry.club.label.includes('שייט');
              const canManageClub = entry.tier >= ManagementTier.CLUB_COORDINATOR;

              return (
                <article
                  key={entry.club.id}
                  className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-sky-50 text-brand-700 flex items-center justify-center shrink-0">
                          {isSailing ? <Ship size={22} /> : <Waves size={22} />}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                            {entry.club.label}
                          </h3>
                          <p className="text-xs font-semibold text-brand-700 truncate">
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
                          aria-label={`ניהול ${entry.club.label}`}
                          className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-brand-700 hover:bg-sky-50 flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Settings2 size={18} />
                        </button>
                      )}
                    </div>

                    {upcoming ? (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600 tabular-nums">
                        <span className="flex items-center gap-1">
                          <Calendar size={13} className="text-brand-600 shrink-0" />
                          <span>{upcoming.dayName}, {upcoming.displayDate}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={13} className="text-slate-400 shrink-0" />
                          <span>{upcoming.startTime}</span>
                        </span>
                        {upcoming.locationName && (
                          <span className="flex items-center gap-1">
                            <MapPin size={13} className="text-emerald-600 shrink-0" />
                            <span>{upcoming.locationName}</span>
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 font-medium">מועד פעילות ייקבע בהמשך</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectClub(entry.club.id)}
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99] whitespace-nowrap"
                  >
                    <span>פתח פעילות</span>
                    <ArrowLeft size={17} />
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {pendingMemberships.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-600 px-1">בקשות הממתינות לאישור</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingMemberships.map(({ club, roleLabel }) => (
              <div
                key={club.id}
                className="bg-amber-50/70 border border-amber-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-900 truncate">{club.label}</div>
                  <div className="text-xs text-amber-800 font-semibold">{roleLabel} · ממתין לאישור מנהל</div>
                </div>
                <button
                  type="button"
                  onClick={onOpenStatus}
                  className="min-h-[44px] px-3 rounded-xl bg-white border border-amber-200 text-amber-900 font-bold text-xs whitespace-nowrap"
                >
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
