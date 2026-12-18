import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAppStore } from '../store';
import { BoatInventory } from '../types';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { PairingBoard } from './PairingBoard';
import { useSearchParams, useNavigate, Navigate } from 'react-router-dom';
import { StepIndicator } from './session/StepIndicator';
import { AttendanceList } from './session/AttendanceList';
import { InventorySelector } from './session/InventorySelector';
import { LoadingScreen } from './layout/LoadingScreen';
import { UpcomingSessionBanner } from './schedule/UpcomingSessionBanner';
import { VoteAlertsBanner } from './whatsapp/VoteAlertsBanner';
import { UnlinkedGroupNotice } from './whatsapp/UnlinkedGroupNotice';
import { WhatsAppLogoIcon } from './whatsapp/WhatsAppLogoIcon';
import { SeaForecastBanner } from './weather/SeaForecastBanner';
import { MarinaWeatherCard } from './weather/MarinaWeatherCard';
import { useWhatsAppPolls } from '../hooks/useWhatsAppPolls';
import { usePermissions } from '../hooks/usePermissions';
import { calculateSessionBoatRecommendation } from '../services/boatAllocationLogic';
import { recordClubAttendance } from '../services/syncService';
import { getDefaultBoatDefs } from '../services/clubEquipmentService';
import { computeNextClubSession } from '../services/scheduleService';
import { getDefaultWeatherConfig } from '../services/weather/weatherDefaults';
import { confirmAction } from '../store/useConfirmStore';

export const SessionManager: React.FC = () => {
  const {
    activeClub, clubs, sessions, people, toggleAttendance, setBulkAttendance,
    updateInventory, runPairing, resetSession, clubSettings, pairingDirtyByClub, isInitialLoading, _hasHydrated,
  } = useAppStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const whatsappState = useWhatsAppPolls();
  const { effectiveClubPeople, updateMemberRole, activePoll } = whatsappState;
  const { isStaff } = usePermissions();

  const currentSession = activeClub ? sessions[activeClub] : undefined;
  const manualStorageKey = activeClub ? `etgarim_manual_inv_${activeClub}` : '';
  const readManualFlag = (key: string) => { try { return Boolean(key && localStorage.getItem(key) === '1'); } catch { return false; } };
  const writeManualFlag = (key: string, val: boolean) => { try { if (key) val ? localStorage.setItem(key, '1') : localStorage.removeItem(key); } catch {} };

  const [localInventory, setLocalInventory] = useState<BoatInventory>(currentSession?.inventory || {});
  const [hasManualInventoryEdit, setHasManualInventoryEdit] = useState<boolean>(() => readManualFlag(manualStorageKey));

  const currentClubObj = activeClub ? clubs.find((c) => c.id === activeClub) : undefined;
  const currentClubLabel = currentClubObj?.label || '';
  const storedDefs = activeClub ? clubSettings[activeClub]?.boatDefinitions : undefined;
  const boatDefinitions = useMemo(
    () => (storedDefs && storedDefs.length > 0 ? storedDefs : activeClub ? getDefaultBoatDefs(activeClub, currentClubLabel) : []),
    [storedDefs, activeClub, currentClubLabel]
  );
  const allClubPeople = useMemo(
    () => (effectiveClubPeople.length > 0 ? effectiveClubPeople : people.filter((p) => p.clubId === activeClub)),
    [effectiveClubPeople, people, activeClub]
  );
  const presentPeople = useMemo(() => {
    if (!currentSession) return [];
    return allClubPeople.filter((p) => currentSession.presentPersonIds.includes(p.id));
  }, [allClubPeople, currentSession]);
  const presentSignature = useMemo(
    () => presentPeople.map((p) => `${p.id}:${p.role}:${p.isSkipper ? 1 : 0}`).join('|'),
    [presentPeople]
  );

  const prevClubRef = useRef<string | null>(activeClub);
  const prevSigRef = useRef<string>(presentSignature);
  useEffect(() => {
    const clubChanged = prevClubRef.current !== activeClub;
    const sigChanged = prevSigRef.current !== presentSignature;
    prevClubRef.current = activeClub;
    prevSigRef.current = presentSignature;
    if (clubChanged) {
      const nextManual = readManualFlag(manualStorageKey);
      setHasManualInventoryEdit(nextManual);
      setLocalInventory(currentSession?.inventory || {});
    } else if (sigChanged) {
      writeManualFlag(manualStorageKey, false);
      setHasManualInventoryEdit(false);
    }
  }, [presentSignature, activeClub, manualStorageKey, currentSession?.inventory]);
  useEffect(() => {
    if (!currentSession || hasManualInventoryEdit || presentPeople.length === 0 || boatDefinitions.length === 0) return;
    setLocalInventory(calculateSessionBoatRecommendation(presentPeople, boatDefinitions, currentSession.inventory).recommendedInventory);
  }, [presentPeople, boatDefinitions, currentSession, hasManualInventoryEdit]);

  if (_hasHydrated && !isInitialLoading && !activeClub) return <Navigate to="/" replace />;
  if (!activeClub) return <LoadingScreen message="מזהה חוג..." />;
  if (isInitialLoading) return <LoadingScreen message="מסנכרן נתוני אימון..." />;

  if (!currentSession) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 max-w-lg mx-auto space-y-4">
        <AlertTriangle className="mx-auto text-amber-500" size={44} />
        <h2 className="text-xl font-extrabold text-slate-900">נתוני אימון חסרים</h2>
        <p className="text-slate-600 text-sm">נסה לחזור למסך הבית ולבחור שוב את החוג.</p>
        <button onClick={() => navigate('/')} className="min-h-[44px] bg-brand-600 text-white px-6 rounded-2xl font-bold">חזור לדף הבית</button>
      </div>
    );
  }

  const clubPeople = people.filter((p) => p.clubId === activeClub);
  const stepParam = searchParams.get('step');
  const step = (stepParam ? Number(stepParam) : (currentSession.teams.length > 0 ? 3 : 1)) as 1 | 2 | 3;
  const handleStepChange = (newStep: number) => setSearchParams({ step: String(newStep) });

  const handleAdvanceToEquipment = () => {
    if (activeClub && presentPeople.length > 0) recordClubAttendance(activeClub, presentPeople, activePoll ? { pollId: activePoll.pollId, question: activePoll.question } : undefined).catch(() => {});
    handleStepChange(2);
  };
  const startPairing = () => { updateInventory(localInventory); runPairing(allClubPeople.length > 0 ? allClubPeople : undefined, boatDefinitions); handleStepChange(3); };
  const handleReset = async () => {
    if (await confirmAction({ title: 'איפוס אימון', message: 'האם לאפס את האימון הנוכחי? כל השיבוצים בלוח יימחקו.', confirmLabel: 'אפס אימון', tone: 'danger' })) {
      writeManualFlag(manualStorageKey, false); resetSession(); setHasManualInventoryEdit(false); handleStepChange(1);
    }
  };
  const handleRemixPrompt = async () => {
    if (await confirmAction({ title: 'ערבוב מחדש', message: 'נתוני המשתתפים השתנו. לעבור לבחירת ציוד ולשבץ מחדש?', confirmLabel: 'המשך' })) handleStepChange(2);
  };

  const clubWxCfg = currentClubObj ? (currentClubObj.weatherConfig || getDefaultWeatherConfig(currentClubObj.id, currentClubObj.label)) : null;
  const showClubWeather = Boolean(clubWxCfg?.enabled && currentClubObj && computeNextClubSession(currentClubObj));
  const linkedGroupNames = whatsappState.linkedGroupItems.length > 0 ? whatsappState.linkedGroupItems.map((i) => i.name) : whatsappState.clubConfig.linkedGroups;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-start justify-between gap-2 print:hidden">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 truncate">{currentClubLabel || 'פעילות'}</h1>
          {linkedGroupNames.length > 0 && (
            <p className="text-xs font-semibold text-slate-500 mt-0.5 flex items-center gap-1.5 break-words"><WhatsAppLogoIcon size={12} /><span>{linkedGroupNames.join(' · ')}</span></p>
          )}
        </div>
        {step === 3 && (
          <button type="button" onClick={handleReset} data-tooltip="איפוס האימון ומחיקת השיבוצים הקיימים בלוח" className="min-h-[40px] px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold text-red-600 hover:bg-red-50 flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            <RotateCcw size={15} /> <span>איפוס אימון</span>
          </button>
        )}
      </div>

      {!whatsappState.isLoading && !whatsappState.error && linkedGroupNames.length === 0 && (
        <UnlinkedGroupNotice availableGroups={whatsappState.availableGroups} onLinkGroup={whatsappState.linkClubGroup} onRetry={whatsappState.retry} />
      )}

      {step !== 3 && <UpcomingSessionBanner club={currentClubObj} canEdit={isStaff} />}

      <div className="print:hidden">
        <StepIndicator currentStep={step} onStepClick={handleStepChange} isStep2Disabled={currentSession.presentPersonIds.length === 0} isStep3Disabled={currentSession.teams.length === 0} />
      </div>

      {(step === 2 || step === 3) && whatsappState.voteAlerts.length > 0 && (
        <div className="print:hidden"><VoteAlertsBanner alerts={whatsappState.voteAlerts} presentIds={currentSession.presentPersonIds} onTogglePerson={toggleAttendance} onDismiss={whatsappState.dismissAlert} onClearAll={whatsappState.clearAlerts} /></div>
      )}

      {step === 3 && Boolean(activeClub && pairingDirtyByClub?.[activeClub]) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-950 p-4 rounded-2xl flex flex-wrap justify-between items-center gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-amber-600 shrink-0" />
            <div>
              <span className="font-extrabold text-sm block">נתוני המשתתפים השתנו</span>
              <span className="text-xs font-medium text-amber-800">מומלץ לשבץ מחדש כדי שהלוח יהיה מעודכן.</span>
            </div>
          </div>
          <button onClick={handleRemixPrompt} data-tooltip="מעבר לשלב הציוד ושיבוץ מחדש של הצוותים" className="min-h-[44px] bg-amber-600 hover:bg-amber-700 text-white px-4 rounded-xl text-sm font-bold whitespace-nowrap">ערבב שוב</button>
        </div>
      )}

      {step !== 3 && (showClubWeather ? <SeaForecastBanner club={currentClubObj} isAdmin={isStaff} compact /> : <MarinaWeatherCard variant="compact" />)}

      {step === 1 && (
        <AttendanceList people={clubPeople} presentIds={currentSession.presentPersonIds} whatsappState={whatsappState} onToggle={toggleAttendance} onBulkSelect={setBulkAttendance} onNext={handleAdvanceToEquipment} />
      )}
      {step === 2 && (
        <InventorySelector
          clubLabel={currentClubLabel} boatDefinitions={boatDefinitions} localInventory={localInventory}
          allClubPeople={allClubPeople} presentPeople={presentPeople} hasManualEdit={hasManualInventoryEdit}
          onInventoryChange={(id, val) => {
            const next = { ...localInventory, [id]: val };
            writeManualFlag(manualStorageKey, true);
            setHasManualInventoryEdit(true);
            setLocalInventory(next);
            updateInventory(next);
          }}
          onApplyRecommendedInventory={(inv) => {
            writeManualFlag(manualStorageKey, false);
            setHasManualInventoryEdit(false);
            setLocalInventory(inv);
            updateInventory(inv);
          }}
          onToggleParticipant={toggleAttendance} onUpdateParticipantRole={updateMemberRole}
          onBack={() => handleStepChange(1)} onStartPairing={startPairing}
        />
      )}
      {step === 3 && <PairingBoard effectivePeople={allClubPeople} boatDefs={boatDefinitions} />}
    </div>
  );
};
