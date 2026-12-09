import React from 'react';
import { Home, Printer } from 'lucide-react';
import { PublicSharePayload } from '../../services/share/sharePayloadSanitizer';
import { ClubTerminology } from '../../services/clubTerminologyService';
import { CleanViewData } from '../../services/share/cleanViewGrouping';
import { ClubDomainBadgeIcon } from './ClubDomainBadgeIcon';

interface PublicShareHeaderProps {
  payload: PublicSharePayload;
  terminology: ClubTerminology;
  cleanData: CleanViewData;
  canReturnHome: boolean;
  onReturnHome: () => void;
}

export const PublicShareHeader: React.FC<PublicShareHeaderProps> = ({
  payload,
  terminology,
  cleanData,
  canReturnHome,
  onReturnHome,
}) => (
  <>
    <div className="flex items-center justify-between gap-2 print:hidden">
      <div className="flex items-center gap-2">
        {canReturnHome && (
          <button
            type="button"
            onClick={onReturnHome}
            className="min-h-[40px] flex items-center gap-1.5 bg-slate-900 text-white hover:bg-slate-800 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
          >
            <Home size={16} /> <span>דף הבית</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[40px] flex items-center gap-1.5 bg-white text-slate-800 hover:bg-slate-50 border border-slate-300 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
        >
          <Printer size={16} /> <span>הדפסה</span>
        </button>
      </div>
      {payload.expiresAt && (
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          קישור זמני עד{' '}
          {new Date(payload.expiresAt).toLocaleString('he-IL', {
            hour: '2-digit',
            minute: '2-digit',
            day: '2-digit',
            month: '2-digit',
          })}
        </span>
      )}
    </div>

    <header className="bg-white px-4 sm:px-5 py-4 rounded-2xl border border-slate-300/90 shadow-2xs print:shadow-none print:border-slate-300 space-y-3">
      <div className="flex items-center gap-3">
        <ClubDomainBadgeIcon domain={terminology.domain} />
        <div className="min-w-0 flex-1">
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 leading-tight [text-wrap:balance]">
            שיבוצי אימון{payload.clubName ? ` — ${payload.clubName}` : ''}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs sm:text-sm font-semibold text-slate-600 tabular-nums">
            <span>{payload.date}</span>
            {payload.time && (<><span aria-hidden="true">·</span><span>{payload.time}</span></>)}
            {payload.location && (<><span aria-hidden="true">·</span><span>{payload.location}</span></>)}
          </div>
        </div>
      </div>

      {payload.note && (
        <p className="text-xs sm:text-sm font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
          {payload.note}
        </p>
      )}

      <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs sm:text-sm tabular-nums">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-700">
          <span className="font-bold text-slate-500">ציוד נדרש:</span>
          {cleanData.equipmentTotals.length > 0 ? (
            cleanData.equipmentTotals.map((eq, idx) => (
              <React.Fragment key={eq.boatType}>
                {idx > 0 && <span aria-hidden="true" className="text-slate-300">·</span>}
                <span className={eq.isSpecial ? 'font-extrabold text-teal-900' : 'font-bold text-slate-900'}>
                  {eq.count} {eq.label}
                </span>
              </React.Fragment>
            ))
          ) : (
            <span className="text-slate-500">—</span>
          )}
        </div>
        <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
          {cleanData.totalMembers} משתתפים
        </span>
      </div>
    </header>
  </>
);
