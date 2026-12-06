import React from 'react';
import { Draggable, Droppable } from '@hello-pangea/dnd';
import { AlertTriangle, ArrowRightLeft, Check, GripVertical, HeartPulse, Phone, ShipWheel, Star, Trash2, UserPlus, X } from 'lucide-react';
import { BoatDefinition, BoatType, Person, Role, TEAM_COLORS, Team, getRoleLabel } from '../../types';

interface PairingTeamCardProps {
  team: Team;
  index: number;
  boatDefinitions: BoatDefinition[];
  unitLabel?: string;
  unitDefinite?: string;
  swapSource: { teamId: string; index: number } | null;
  deletingItems: Set<string>;
  canViewMedical: boolean;
  canViewPhones: boolean;
  onUpdateBoatType: (teamId: string, type: BoatType) => void;
  onOpenAddMember: (teamId: string) => void;
  onDeleteTeam: (teamId: string, count: number) => void;
  onRemoveMember: (teamId: string, person: Person) => void;
  onSwapClick: (teamId: string, index: number) => void;
  onInspectContact: (person: Person) => void;
}

const getMemberStyle = (role: Role) => {
  switch (role) {
    case Role.INSTRUCTOR: return 'bg-cyan-50/90 border-cyan-200';
    case Role.VOLUNTEER: return 'bg-orange-50/90 border-orange-200';
    case Role.MEMBER: return 'bg-sky-50/90 border-sky-200';
    case Role.GUEST: return 'bg-emerald-50/90 border-emerald-200';
    default: return 'bg-slate-50 border-slate-200';
  }
};

const getRankColor = (rank: number) => (rank <= 2 ? 'text-red-500' : rank === 3 ? 'text-amber-500' : 'text-emerald-600');

export const PairingTeamCard: React.FC<PairingTeamCardProps> = ({
  team, index, boatDefinitions, unitLabel = 'קבוצה', unitDefinite = 'הקבוצה', swapSource, deletingItems, canViewMedical, canViewPhones,
  onUpdateBoatType, onOpenAddMember, onDeleteTeam, onRemoveMember, onSwapClick, onInspectContact,
}) => {
  if (deletingItems.has(team.id)) return null;

  const boatDef = boatDefinitions.find((d) => d.id === team.boatType);
  const capacity = boatDef?.capacity || 99;
  const isOverCapacity = team.members.length > capacity;
  const minSkippers = boatDef?.minSkippers || 0;
  const currentSkippers = team.members.filter((m) => m.isSkipper).length;
  const isMissingSkipper = minSkippers > 0 && currentSkippers < minSkippers;
  const hasWarnings = Boolean(team.warnings?.length) || isOverCapacity || isMissingSkipper;

  let containerClass = TEAM_COLORS[index % TEAM_COLORS.length];
  if (isOverCapacity) containerClass = 'border-red-500 bg-red-50';
  else if (isMissingSkipper) containerClass = 'border-red-400 bg-red-50/70';
  else if (hasWarnings) containerClass = 'border-amber-300 bg-amber-50/70';

  return (
    <div className={`rounded-2xl shadow-sm border-2 flex flex-col overflow-hidden transition-colors ${containerClass}`}>
      <div className="px-3 py-2 border-b border-slate-200/70 bg-white/50 flex justify-between items-center gap-2">
        <div className="flex gap-1.5 items-center min-w-0">
          <select
            value={team.boatType || ''}
            onChange={(e) => onUpdateBoatType(team.id, e.target.value as BoatType)}
            onMouseDown={(e) => e.stopPropagation()}
            className="font-extrabold text-slate-900 text-base bg-transparent border-none focus:ring-0 cursor-pointer outline-none max-w-[140px] min-h-[40px]"
          >
            {boatDefinitions.map((def) => <option key={def.id} value={def.id}>{def.label}</option>)}
            {!boatDefinitions.find((d) => d.id === team.boatType) && team.boatType && <option value={team.boatType}>{team.boatType}</option>}
          </select>
          {hasWarnings && <AlertTriangle size={18} className={isOverCapacity || isMissingSkipper ? 'text-red-600 shrink-0' : 'text-amber-600 shrink-0'} />}
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button type="button" onClick={() => onOpenAddMember(team.id)} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-brand-700 rounded-xl hover:bg-white/80" title="הוסף משתתף" aria-label="הוסף משתתף">
            <UserPlus size={17} />
          </button>
          <button type="button" onClick={() => onDeleteTeam(team.id, team.members.length)} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-red-600 rounded-xl hover:bg-white/80" title={`מחק ${unitLabel}`} aria-label={`מחק ${unitLabel}`}>
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      {hasWarnings && (
        <div className={`px-3 py-1.5 text-xs border-b font-bold ${isOverCapacity || isMissingSkipper ? 'bg-red-100 text-red-900 border-red-200' : 'bg-amber-100 text-amber-900 border-amber-200'}`}>
          {isOverCapacity ? `חריגה מקיבולת (${team.members.length}/${capacity})` : isMissingSkipper ? `חסר סקיפר (${currentSkippers}/${minSkippers})` : team.warnings?.join(', ')}
        </div>
      )}

      {team.buddyGroup && (
        <div className="px-3 py-1 text-xs font-bold bg-sky-100/80 text-sky-900 border-b border-sky-200">{team.buddyGroup}</div>
      )}

      <Droppable droppableId={team.id}>
        {(provided, snapshot) => (
          <div ref={provided.innerRef} {...provided.droppableProps} className={`p-2.5 flex-1 flex flex-col gap-2 min-h-[120px] ${snapshot.isDraggingOver ? 'bg-white/50' : ''}`}>
            {team.members.map((member: Person, mIndex: number) => {
              const isSwappingMe = swapSource?.teamId === team.id && swapSource?.index === mIndex;
              const isMemberDeleting = deletingItems.has(member.id);
              const hasMedical = canViewMedical && Boolean(member.notes?.trim());
              const hasPhone = canViewPhones && Boolean(member.phone?.trim());

              return (
                <Draggable key={member.id} draggableId={member.id} index={mIndex}>
                  {(dragProvided, dragSnap) => (
                    <div
                      ref={dragProvided.innerRef}
                      {...dragProvided.draggableProps}
                      style={{ ...dragProvided.draggableProps.style, opacity: isMemberDeleting ? 0 : 1 }}
                      onClick={() => swapSource && onSwapClick(team.id, mIndex)}
                    >
                      <div className={`p-2.5 rounded-xl border flex items-center justify-between gap-1.5 select-none ${dragSnap.isDragging ? 'shadow-2xl bg-white ring-2 ring-brand-500 z-50' : 'shadow-2xs'} ${getMemberStyle(member.role)} ${isSwappingMe ? 'ring-2 ring-brand-600' : ''}`}>
                        <div {...dragProvided.dragHandleProps} className="min-h-[44px] min-w-[36px] text-slate-400 hover:text-brand-600 rounded-lg flex items-center justify-center shrink-0 cursor-grab active:cursor-grabbing touch-none" style={{ touchAction: 'none' }}>
                          <GripVertical size={20} />
                        </div>

                        <div className="flex-1 min-w-0 px-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-slate-900 text-base leading-tight truncate">{member.name}</span>
                            {member.isSkipper && <ShipWheel size={14} className="text-brand-700 shrink-0" />}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs text-slate-600 font-semibold">{getRoleLabel(member.role, member.gender)}</span>
                            <div className="flex" aria-hidden="true">
                              {Array.from({ length: member.rank }).map((_, i) => <Star key={i} size={12} className={`fill-current ${getRankColor(member.rank)}`} />)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center shrink-0">
                          {(hasMedical || hasPhone) && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onInspectContact(member); }}
                              className={`min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg ${hasMedical ? 'text-red-600 hover:bg-red-100/70' : 'text-slate-500 hover:bg-white/70'}`}
                              title="טלפון והערות רפואיות"
                              aria-label={`פרטי קשר של ${member.name}`}
                            >
                              {hasMedical ? <HeartPulse size={16} /> : <Phone size={15} />}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onSwapClick(team.id, mIndex); }}
                            className={`min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg ${isSwappingMe ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-white hover:text-brand-700'}`}
                            title="החלף מיקום"
                            aria-label={`החלף את ${member.name}`}
                          >
                            {isSwappingMe ? <Check size={17} /> : <ArrowRightLeft size={16} />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onRemoveMember(team.id, member); }}
                            className="min-h-[44px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-red-600 rounded-lg hover:bg-white/80"
                            title={`הסר מ${unitDefinite}`}
                            aria-label={`הסר את ${member.name}`}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </Draggable>
              );
            })}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
};
