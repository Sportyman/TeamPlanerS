import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BoatDefinition, BoatInventory, Person, Role, getRoleLabel } from '../../types';
import { calculateSessionBoatRecommendation } from '../../services/boatAllocationLogic';
import { Settings, Anchor, Wind, ShipWheel, ArrowLeft, Sparkles, AlertTriangle, Users, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getClubCapabilities } from '../../services/clubCapabilitiesService';
import { confirmAction } from '../../store/useConfirmStore';

interface InventorySelectorProps {
  clubLabel: string;
  boatDefinitions: BoatDefinition[];
  localInventory: BoatInventory;
  allClubPeople: Person[];
  presentPeople: Person[];
  hasManualEdit: boolean;
  onInventoryChange: (id: string, val: number) => void;
  onApplyRecommendedInventory: (inv: BoatInventory) => void;
  onToggleParticipant: (personId: string) => void;
  onUpdateParticipantRole: (person: Person, role: Role, isSkipper?: boolean) => Promise<void>;
  onStartPairing: () => void;
  onBack: () => void;
}

export const InventorySelector: React.FC<InventorySelectorProps> = ({
  clubLabel, boatDefinitions, localInventory, allClubPeople, presentPeople, hasManualEdit,
  onInventoryChange, onApplyRecommendedInventory, onToggleParticipant, onUpdateParticipantRole, onStartPairing, onBack,
}) => {
  const navigate = useNavigate();
  const [showParticipants, setShowParticipants] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const { usesSkippers } = getClubCapabilities({ id: '', label: clubLabel }, boatDefinitions);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
  }, []);

  const totalBoats = Object.values(localInventory).reduce<number>((a, b) => a + (Number(b) || 0), 0);
  const totalSeats = boatDefinitions.reduce((sum, def) => sum + (Number(localInventory[def.id]) || 0) * def.capacity, 0);
  const recommendation = useMemo(() => calculateSessionBoatRecommendation(presentPeople, boatDefinitions, localInventory), [presentPeople, boatDefinitions, localInventory]);
  const absentPeople = useMemo(() => allClubPeople.filter((p) => !presentPeople.some((pr) => pr.id === p.id)), [allClubPeople, presentPeople]);
  const hasDivergedFromRecommended = useMemo(
    () => boatDefinitions.some((def) => (Number(localInventory[def.id]) || 0) !== (Number(recommendation.recommendedInventory[def.id]) || 0)),
    [boatDefinitions, localInventory, recommendation]
  );
  const hasCalculationImpact = presentPeople.length > 0 && hasManualEdit && (hasDivergedFromRecommended || totalSeats < presentPeople.length);

  const handleStartClick = async () => {
    if (hasCalculationImpact) {
      const hasShortage = totalSeats < presentPeople.length;
      const ok = await confirmAction({
        title: hasShortage ? 'חוסר במקומות ציוד' : 'להמשיך ללא חישוב מחדש?',
        message: hasShortage
          ? `הוגדרו ${totalSeats} מקומות ל-${presentPeople.length} משתתפים. להמשיך לשיבוץ?`
          : 'הציוד שונה ידנית. להמשיך לשיבוץ עם הכמויות שהוזנו?',
        confirmLabel: 'המשך',
        cancelLabel: 'חזרה',
        tone: hasShortage ? 'danger' : 'primary',
      });
      if (!ok) return;
    }
    onStartPairing();
  };

  return (
    <div ref={sectionRef} tabIndex={-1} className="surface-3d p-4 sm:p-6 rounded-3xl max-w-2xl mx-auto space-y-5 outline-none scroll-mt-4">
      <div className="flex justify-between items-start gap-2 border-b border-sky-100 pb-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">ציוד זמין היום</h2>
          <div className="mt-1 flex items-center gap-x-1.5 sm:gap-x-2 text-xs sm:text-sm text-slate-600 font-medium tabular-nums flex-nowrap whitespace-nowrap">
            <span className="whitespace-nowrap">כלי שיט: <strong className="text-brand-700 font-bold">{totalBoats}</strong></span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">מקומות: <strong className="font-bold text-slate-800">{totalSeats}</strong></span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">נוכחים: <strong className="font-bold text-slate-800">{presentPeople.length}</strong></span>
          </div>
        </div>
        <button onClick={() => navigate('/app/manage?view=INVENTORY')} data-tooltip="מעבר להגדרת סוגי הכלים והקיבולת של החוג" className="min-h-[38px] text-xs font-bold text-brand-700 tile-3d px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 shrink-0 whitespace-nowrap">
          <Settings size={14} /> הגדר ציוד
        </button>
      </div>

      {presentPeople.length > 0 && boatDefinitions.length > 0 && (
        <div className="border border-sky-200 bg-sky-50/60 rounded-2xl p-3.5 sm:p-4 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-brand-900 min-w-0">
              <Sparkles size={15} className="text-brand-600 shrink-0" />
              <span>{hasDivergedFromRecommended ? 'המלצת מערכת (הציוד שונה ידנית)' : 'ברירת מחדל מומלצת למשתתפי היום'}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto min-w-0">
              <button type="button" onClick={() => setShowParticipants((v) => !v)} data-tooltip="פתיחה או סגירה של רשימת המשתתפים הנוכחים ועדכון תפקידים" className="min-h-[38px] flex-1 sm:flex-initial justify-center px-3 rounded-xl tile-3d text-slate-700 text-xs font-bold flex items-center gap-1 whitespace-nowrap">
                <Users size={13} /> <span>משתתפים היום ({presentPeople.length})</span> {showParticipants ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
              {hasDivergedFromRecommended && (
                <button type="button" onClick={() => onApplyRecommendedInventory(recommendation.recommendedInventory)} data-tooltip="איפוס כמויות הכלים להמלצה האוטומטית של המערכת" className="min-h-[38px] flex-1 sm:flex-initial justify-center px-3 rounded-xl btn-3d-primary text-white text-xs font-bold whitespace-nowrap">
                  חשב מחדש לפי ההמלצה
                </button>
              )}
            </div>
          </div>
          <p className="text-xs text-slate-700 tabular-nums">{recommendation.summaryText}</p>
          {recommendation.warnings.map((w, idx) => (
            <div key={idx} className="flex items-start gap-1.5 text-xs text-amber-800 font-semibold"><AlertTriangle size={13} className="shrink-0 mt-0.5" /><span>{w}</span></div>
          ))}
        </div>
      )}

      {showParticipants && (
        <div className="border border-sky-200 rounded-2xl bg-sky-50/40 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-700 tabular-nums">
              מתנדבים/מדריכים: {recommendation.stats.volunteersCount} · חברים/אורחים: {presentPeople.length - recommendation.stats.volunteersCount}
              {usesSkippers ? ` · סקיפרים: ${recommendation.stats.skippersCount}` : ''}
            </span>
            {absentPeople.length > 0 && (
              <select value="" onChange={(e) => { if (e.target.value) onToggleParticipant(e.target.value); }} className="text-xs border border-sky-200 rounded-lg px-2.5 py-1.5 bg-white">
                <option value="">+ הוסף משתתף לאימון...</option>
                {absentPeople.map((p) => (<option key={p.id} value={p.id}>{p.name} ({getRoleLabel(p.role, p.gender)})</option>))}
              </select>
            )}
          </div>
          <div className="divide-y divide-slate-200 max-h-56 overflow-y-auto bg-white border border-sky-100 rounded-xl">
            {presentPeople.map((p) => (
              <div key={p.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-bold text-slate-900">{p.name}</span>
                  <span className="text-slate-500 mr-1.5">· דירוג {p.rank}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select value={p.role} onChange={(e) => onUpdateParticipantRole(p, e.target.value as Role)} className="border border-slate-200 rounded-lg px-2 py-1 bg-white font-semibold">
                    <option value={Role.UNASSIGNED}>לא הוגדר *</option>
                    <option value={Role.MEMBER}>{getRoleLabel(Role.MEMBER, p.gender)}</option>
                    <option value={Role.VOLUNTEER}>{getRoleLabel(Role.VOLUNTEER, p.gender)}</option>
                    <option value={Role.INSTRUCTOR}>{getRoleLabel(Role.INSTRUCTOR, p.gender)}</option>
                    <option value={Role.GUEST}>{getRoleLabel(Role.GUEST, p.gender)}</option>
                  </select>
                  <button type="button" onClick={() => onToggleParticipant(p.id)} className="p-1 text-slate-400 hover:text-red-600" title="הסר מנוכחות היום">
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-6">
        {boatDefinitions.map((def) => (
          <div key={def.id} className="group">
            <label className="flex items-center justify-between mb-2">
              <div className="flex flex-col">
                <span className="font-bold text-slate-700 group-hover:text-brand-600 transition-colors">{def.label}</span>
                <div className="flex gap-2 flex-wrap mt-1 text-[10px] text-slate-500 font-bold">
                  <span className="flex items-center gap-1">{def.isStable ? <Anchor size={10} /> : <Wind size={10} />}{def.isStable ? 'יציב' : 'מהיר'}</span>
                  <span aria-hidden="true">·</span><span>קיבולת: {def.capacity}</span>
                  {(def.minSkippers || 0) > 0 && (<><span aria-hidden="true">·</span><span className="text-blue-600 flex items-center gap-0.5"><ShipWheel size={10} /> נדרש סקיפר</span></>)}
                </div>
              </div>
              <span className="text-brand-600 font-mono font-extrabold text-2xl tabular-nums">{localInventory[def.id] || 0}</span>
            </label>
            <input type="range" min="0" max="20" value={localInventory[def.id] || 0} onChange={(e) => onInventoryChange(def.id, Number(e.target.value))} className="w-full h-2 bg-sky-100 rounded-lg appearance-none cursor-pointer accent-brand-600 focus:ring-2 focus:ring-brand-500/20" />
          </div>
        ))}
        {boatDefinitions.length === 0 && (
          <div className="text-center py-8 text-slate-400 text-sm bg-slate-50 rounded-2xl border border-slate-100 border-dashed italic">
            לא הוגדר ציוד לחוג זה. <button onClick={() => navigate('/app/manage?view=INVENTORY')} className="text-brand-600 font-bold underline">לחץ להוספה</button>
          </div>
        )}
      </div>

      <div className="pt-4 flex justify-between gap-4">
        <button onClick={onBack} data-tooltip="חזרה לשלב סימון הנוכחות" className="min-h-[48px] px-4 text-slate-500 font-bold hover:text-slate-800 transition-colors">ביטול</button>
        <button onClick={handleStartClick} disabled={boatDefinitions.length === 0} data-tooltip="יצירת לוח שיבוצים אוטומטי לפי המשתתפים והכלים" className="flex-1 min-h-[50px] btn-3d-primary disabled:opacity-50 text-white px-8 rounded-2xl font-extrabold text-lg flex items-center justify-center gap-2">
          צור שיבוצים <ArrowLeft size={20} />
        </button>
      </div>
    </div>
  );
};
