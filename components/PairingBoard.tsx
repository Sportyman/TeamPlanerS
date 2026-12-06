import React, { useState } from 'react';
import { DragDropContext, DropResult } from '@hello-pangea/dnd';
import { Eye, Plus, Printer, RotateCcw, RotateCw, Share2, Shuffle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';
import { confirmAction } from '../store/useConfirmStore';
import { usePairingShare } from '../hooks/usePairingShare';
import { usePermissions } from '../hooks/usePermissions';
import { Team, Person, BoatDefinition } from '../types';
import { PairingTeamCard } from './pairing/PairingTeamCard';
import { PairingShareModal } from './pairing/PairingShareModal';
import { PairingAddMemberModal } from './pairing/PairingAddMemberModal';
import { PairingPrintView } from './pairing/PairingPrintView';
import { ParticipantContactSheet } from './session/ParticipantContactSheet';
import { resolveClubTerminology } from '../services/clubTerminologyService';

interface PairingBoardProps {
  effectivePeople?: Person[];
  boatDefs?: BoatDefinition[];
}

export const PairingBoard: React.FC<PairingBoardProps> = ({ effectivePeople, boatDefs }) => {
  const navigate = useNavigate();
  const {
    activeClub, sessions, histories, futures, people, reorderSessionMembers, swapMembers,
    undo, redo, updateTeamBoatType, runPairing, addManualTeam, removeTeam, addGuestToTeam,
    assignMemberToTeam, removeMemberFromTeam, clubSettings, clubs, addNotification,
  } = useAppStore();
  const { canViewMedical, canViewPhones } = usePermissions();

  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [swapSource, setSwapSource] = useState<{ teamId: string; index: number } | null>(null);
  const [addMemberTeamId, setAddMemberTeamId] = useState<string | null>(null);
  const [deletingItems, setDeletingItems] = useState<Set<string>>(new Set());
  const [inspectPerson, setInspectPerson] = useState<Person | null>(null);

  const session = activeClub ? sessions[activeClub] : undefined;
  const history = activeClub ? histories[activeClub] : undefined;
  const future = activeClub ? futures[activeClub] : undefined;
  const boatDefinitions = boatDefs && boatDefs.length > 0 ? boatDefs : ((activeClub ? clubSettings[activeClub]?.boatDefinitions : undefined) || []);
  const boatLabels: Record<string, string> = Object.fromEntries(boatDefinitions.map((d) => [d.id, d.label]));
  const currentClubObj = clubs.find((c) => c.id === activeClub) || (activeClub ? { id: activeClub, label: '' } : null);
  const terminology = resolveClubTerminology(currentClubObj, boatDefinitions.map((d) => d.label));

  const { createShareUrl } = usePairingShare({
    activeClub, teams: session?.teams || [], clubs, boatLabels, onNotify: addNotification,
  });

  if (!activeClub) return null;
  if (!session) return <div className="p-6 text-center text-slate-500 font-semibold">טוען נתונים...</div>;

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    reorderSessionMembers(result.source.droppableId, result.source.index, result.destination.droppableId, result.destination.index);
  };

  const handleSwapClick = (teamId: string, index: number) => {
    if (!swapSource) { setSwapSource({ teamId, index }); return; }
    if (swapSource.teamId !== teamId || swapSource.index !== index) swapMembers(swapSource.teamId, swapSource.index, teamId, index);
    setSwapSource(null);
  };

  const handleRemix = async () => {
    const ok = await confirmAction({ title: 'ערבוב שיבוץ מחדש', message: 'השיבוץ הנוכחי יוחלף בשיבוץ חדש. להמשיך?', confirmLabel: 'ערבב מחדש' });
    if (ok) runPairing(effectivePeople && effectivePeople.length > 0 ? effectivePeople : undefined, boatDefinitions.length > 0 ? boatDefinitions : undefined);
  };

  const handleDeleteWithAnim = (id: string, action: () => void) => {
    setDeletingItems((prev) => new Set(prev).add(id));
    window.setTimeout(() => {
      action();
      setDeletingItems((prev) => { const next = new Set(prev); next.delete(id); return next; });
    }, 220);
  };

  const handleDeleteTeam = async (teamId: string, count: number) => {
    if (count > 0) {
      const ok = await confirmAction({
        title: `מחיקת ${terminology.unitLabel}`,
        message: `${terminology.inThisUnit} יש ${count} משתתפים. למחוק בכל זאת? המשתתפים יישארו ברשימת הנוכחות.`,
        confirmLabel: `מחק ${terminology.unitLabel}`,
        tone: 'danger',
      });
      if (!ok) return;
    }
    handleDeleteWithAnim(teamId, () => removeTeam(teamId));
  };

  const handleRemoveMember = async (teamId: string, person: Person) => {
    const ok = await confirmAction({ title: `הסרת משתתף מ${terminology.unitLabel}`, message: `להסיר את ${person.name} מ${terminology.unitDefinite}?`, confirmLabel: 'הסר', tone: 'danger' });
    if (ok) handleDeleteWithAnim(person.id, () => removeMemberFromTeam(teamId, person.id));
  };

  const handleShareClick = async () => {
    const url = await createShareUrl();
    if (!url) return;
    if (navigator.share) {
      try { await navigator.share({ title: 'שיבוצי אימון', text: 'הנה שיבוצי האימון להיום:', url }); return; }
      catch (err) { if ((err as Error).name === 'AbortError') return; }
    }
    setShareUrl(url);
  };

  const handleOpenCleanView = async () => {
    const url = await createShareUrl();
    if (!url) return;
    if (url.includes('#')) navigate(url.split('#')[1]);
    else setShareUrl(url);
  };

  const inventoryStatus = boatDefinitions.map((def) => ({
    ...def, used: session.teams.filter((t) => t.boatType === def.id).length, total: session.inventory[def.id] || 0,
  }));
  const allClubPeople = effectivePeople && effectivePeople.length > 0 ? effectivePeople : people.filter((p) => p.clubId === activeClub);
  const assignments = new Map<string, string>();
  session.teams.forEach((t, idx) => t.members.forEach((m) => assignments.set(m.id, `${terminology.unitLabel} ${idx + 1}`)));

  return (
    <div className="space-y-5 pb-16">
      <PairingShareModal
        shareUrl={shareUrl} onClose={() => setShareUrl(null)}
        onCopy={() => {
          if (!shareUrl) return;
          navigator.clipboard.writeText(shareUrl).then(() => { addNotification('קישור השיתוף הועתק (בתוקף ל-24 שעות)!', 'SUCCESS'); setShareUrl(null); });
        }}
        onOpenInline={() => { const u = shareUrl; setShareUrl(null); if (u && u.includes('#')) navigate(u.split('#')[1]); }}
      />
      <PairingAddMemberModal
        isOpen={Boolean(addMemberTeamId)} allClubPeople={allClubPeople} assignments={assignments} onClose={() => setAddMemberTeamId(null)}
        onAssignExisting={(pid) => { if (addMemberTeamId) assignMemberToTeam(addMemberTeamId, pid); setAddMemberTeamId(null); }}
        onAddGuest={(name) => { if (addMemberTeamId) addGuestToTeam(addMemberTeamId, name); setAddMemberTeamId(null); }}
      />

      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 flex flex-wrap gap-3 items-center justify-center print:hidden">
        <span className="text-xs font-bold text-slate-400">מלאי:</span>
        {inventoryStatus.map((stat) => (
          <div key={stat.id} className="flex items-center gap-1.5 text-xs tabular-nums">
            <span className="text-slate-700 font-semibold">{stat.label}:</span>
            <span className={`font-mono font-bold px-1.5 py-0.5 rounded ${stat.used > stat.total ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
              {stat.used}/{stat.total}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-extrabold text-slate-900">לוח שיבוצים</h2>
          <button onClick={addManualTeam} className="min-h-[44px] bg-brand-600 hover:bg-brand-700 text-white px-3.5 rounded-xl flex items-center gap-1.5 text-sm font-bold whitespace-nowrap">
            <Plus size={17} /> <span>הוסף {terminology.unitLabel}</span>
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          {swapSource && <span className="text-xs font-bold text-brand-700 bg-sky-50 px-3 py-2 rounded-xl">בחר משתתף שני להחלפה...</span>}
          <button onClick={handleRemix} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-brand-700 hover:bg-sky-50" title="ערבב מחדש" aria-label="ערבב מחדש"><Shuffle size={18} /></button>
          <button onClick={undo} disabled={!history?.length} className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 text-xs font-bold whitespace-nowrap"><RotateCcw size={16} /> <span>ביטול</span></button>
          <button onClick={redo} disabled={!future?.length} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40" aria-label="בצע שוב"><RotateCw size={17} /></button>
          <button onClick={handleOpenCleanView} className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"><Eye size={16} /> <span>מבט נקי</span></button>
          <button onClick={handleShareClick} className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"><Share2 size={16} /> <span>שיתוף</span></button>
          <button onClick={() => window.print()} className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"><Printer size={16} /> <span>הדפס</span></button>
        </div>
      </div>

      <div className="print:hidden">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {session.teams.map((team: Team, index: number) => (
              <PairingTeamCard
                key={team.id} team={team} index={index} boatDefinitions={boatDefinitions}
                unitLabel={terminology.unitLabel} unitDefinite={terminology.unitDefinite}
                swapSource={swapSource} deletingItems={deletingItems}
                canViewMedical={canViewMedical} canViewPhones={canViewPhones}
                onUpdateBoatType={updateTeamBoatType} onOpenAddMember={setAddMemberTeamId}
                onDeleteTeam={handleDeleteTeam} onRemoveMember={handleRemoveMember}
                onSwapClick={handleSwapClick} onInspectContact={setInspectPerson}
              />
            ))}
          </div>
        </DragDropContext>
      </div>

      <ParticipantContactSheet person={inspectPerson} canViewPhones={canViewPhones} canViewMedical={canViewMedical} onClose={() => setInspectPerson(null)} />
      <PairingPrintView club={clubs.find((c) => c.id === activeClub)} teams={session.teams} boatLabels={boatLabels} />
    </div>
  );
};