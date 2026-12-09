import React, { useMemo, useState } from 'react';
import { VoteChangeAlert } from '../../types/whatsapp';
import { WhatsAppAvatar } from './WhatsAppAvatar';
import { BellRing, Check, ChevronDown, ChevronUp, Users, X } from 'lucide-react';

interface VoteAlertsBannerProps {
  alerts: VoteChangeAlert[];
  presentIds: string[];
  onTogglePerson?: (personId: string) => void;
  onDismiss: (alertId: string) => void;
  onClearAll: () => void;
}

const isRoutineConfirmation = (a: VoteChangeAlert): boolean =>
  a.previousIntent === 'UNVOTED' && a.newIntent === 'ATTENDING' && a.previousOptions.length === 0;

export const VoteAlertsBanner: React.FC<VoteAlertsBannerProps> = ({
  alerts,
  presentIds,
  onTogglePerson,
  onDismiss,
  onClearAll,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showRoutineNames, setShowRoutineNames] = useState(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => new Set());

  const hasUnseen = useMemo(() => alerts.some((a) => !seenIds.has(a.id)), [alerts, seenIds]);

  const { importantAlerts, routineAlerts } = useMemo(() => {
    const important: VoteChangeAlert[] = [];
    const routine: VoteChangeAlert[] = [];
    alerts.forEach((a) => {
      if (isRoutineConfirmation(a)) routine.push(a);
      else important.push(a);
    });
    return { importantAlerts: important, routineAlerts: routine };
  }, [alerts]);

  if (alerts.length === 0) return null;

  const handleToggleAccordion = () => {
    if (isOpen) {
      setSeenIds((prev) => {
        const next = new Set(prev);
        alerts.forEach((a) => next.add(a.id));
        return next;
      });
      setIsOpen(false);
    } else {
      setIsOpen(true);
    }
  };

  const renderAlertRow = (alert: VoteChangeAlert) => {
    const prevLabel = alert.previousOptions.length ? alert.previousOptions.join(', ') : 'לא הצביע';
    const newLabel = alert.newOptions.length ? alert.newOptions.join(', ') : 'ביטל הצבעה';
    const isCurrentlyPresent = alert.personId ? presentIds.includes(alert.personId) : false;
    const needsManualAdd = alert.personId && alert.newIntent === 'ATTENDING' && !isCurrentlyPresent;
    const needsManualRemove = alert.personId && alert.newIntent === 'DECLINING' && isCurrentlyPresent;

    return (
      <div key={alert.id} className="py-2 flex items-center justify-between gap-2.5 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <WhatsAppAvatar name={alert.displayName} src={alert.profilePicUrl} sizeClass="w-7 h-7 text-[11px]" />
          <div className="min-w-0 text-xs leading-snug">
            <span className="font-bold text-slate-900">{alert.displayName}</span>{' '}
            <span className="text-slate-700">שינה מ-״{prevLabel}״ ל-״{newLabel}״</span>
            <span className="text-slate-500 mr-2 tabular-nums">
              {new Date(alert.detectedAt).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onTogglePerson && alert.personId && (needsManualAdd || needsManualRemove) && (
            <button
              type="button"
              onClick={() => { onTogglePerson(alert.personId!); onDismiss(alert.id); }}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-100 flex items-center gap-1 whitespace-nowrap min-h-[34px]"
            >
              <Check size={13} />
              <span>{needsManualAdd ? 'סמן כנוכח' : 'הסר מנוכחים'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onDismiss(alert.id)}
            aria-label="סגור התראה"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 min-h-[34px] min-w-[34px] flex items-center justify-center"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    );
  };

  const containerCls = hasUnseen
    ? 'border border-amber-300 bg-amber-50/75 rounded-xl overflow-hidden transition-colors duration-200'
    : 'border border-slate-200/80 bg-slate-50/60 rounded-xl overflow-hidden transition-colors duration-200';
  const headerTextCls = hasUnseen ? 'text-amber-950 font-bold' : 'text-slate-500 font-semibold';
  const iconCls = hasUnseen ? 'text-amber-700' : 'text-slate-400';
  const dividerCls = hasUnseen ? 'border-t border-amber-200/70 divide-y divide-amber-200/60' : 'border-t border-slate-200/70 divide-y divide-slate-200/60';

  return (
    <div className={containerCls}>
      <div className="px-3 py-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleToggleAccordion}
          aria-expanded={isOpen}
          className={`flex items-center gap-2 min-w-0 flex-1 text-right text-xs ${headerTextCls}`}
        >
          <span className="relative shrink-0">
            <BellRing size={15} className={iconCls} />
            {hasUnseen && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />}
          </span>
          <span className="truncate">
            הצבעות חדשות ועדכונים ({alerts.length})
            {importantAlerts.length > 0 && (
              <span className={`${hasUnseen ? 'text-rose-700 font-extrabold' : 'text-slate-500 font-semibold'} mr-1.5`}>
                · {importantAlerts.length} שינויים/ביטולים
              </span>
            )}
            {routineAlerts.length > 0 && (
              <span className={`${hasUnseen ? 'text-amber-800 font-semibold' : 'text-slate-500 font-normal'} mr-1.5`}>
                · +{routineAlerts.length} אישורי הגעה
              </span>
            )}
          </span>
          {isOpen ? <ChevronUp size={15} className={`${iconCls} shrink-0`} /> : <ChevronDown size={15} className={`${iconCls} shrink-0`} />}
        </button>

        <button
          type="button"
          onClick={onClearAll}
          className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 ${hasUnseen ? 'text-amber-800 hover:bg-amber-100' : 'text-slate-500 hover:bg-slate-200/70'}`}
        >
          נקה הכל
        </button>
      </div>

      {isOpen && (
        <div className={`px-3 pb-2.5 pt-1 max-h-64 overflow-y-auto ${dividerCls}`}>
          {importantAlerts.map(renderAlertRow)}

          {routineAlerts.length > 0 && (
            <div className="py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                  <Users size={14} className="text-emerald-700 shrink-0" />
                  <span>{routineAlerts.length} אישורי הגעה חדשים נכנסו אוטומטית לרשימה</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRoutineNames((v) => !v)}
                  className="text-[11px] font-bold text-slate-700 hover:underline whitespace-nowrap shrink-0"
                >
                  {showRoutineNames ? 'הסתר שמות' : 'הצג שמות'}
                </button>
              </div>
              {showRoutineNames && (
                <div className="text-[11px] text-slate-700 bg-white/80 rounded-lg p-2 leading-relaxed">
                  {routineAlerts.map((a) => a.displayName).join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
