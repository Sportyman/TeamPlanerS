import React from 'react';
import { Link2 } from 'lucide-react';
import { BoatDefinition, BoatType, Person } from '../../types';
import { BoardPairingGroup } from '../../services/pairing/boardGrouping';
import { getBoardGroupTheme } from '../../services/pairing/groupPalette';
import { PairingTeamCard } from './PairingTeamCard';

interface PairingGroupSectionProps {
  group: BoardPairingGroup;
  boatDefinitions: BoatDefinition[];
  unitLabel: string;
  unitDefinite: string;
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

export const PairingGroupSection: React.FC<PairingGroupSectionProps> = ({
  group,
  boatDefinitions,
  unitLabel,
  unitDefinite,
  swapSource,
  deletingItems,
  canViewMedical,
  canViewPhones,
  onUpdateBoatType,
  onOpenAddMember,
  onDeleteTeam,
  onRemoveMember,
  onSwapClick,
  onInspectContact,
}) => {
  const theme = getBoardGroupTheme(group);
  const isLinked = group.memberCount >= 2 && !group.isUnassigned;

  return (
    <section
      className={`rounded-3xl border-2 p-3 sm:p-4 space-y-2.5 shadow-2xs ${theme.sectionClass} ${
        group.teams.length > 1 ? 'md:col-span-2' : ''
      }`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 min-w-0">
          {group.groupNumber > 0 ? (
            <span className={`px-2.5 py-0.5 rounded-lg text-xs font-black tabular-nums flex items-center gap-1 ${theme.badgeClass}`}>
              {isLinked && <Link2 size={12} />}
              <span>{group.title}</span>
            </span>
          ) : (
            <span className="text-xs font-extrabold text-slate-700">{group.title}</span>
          )}
          <span className="text-xs sm:text-sm font-extrabold text-slate-800">{group.sizeLabel}</span>
          {group.memberCount > 0 && (
            <span className="text-xs font-semibold text-slate-500 tabular-nums">· {group.memberCount} משתתפים</span>
          )}
        </div>
        {group.equipmentSummary && (
          <span className="text-xs font-bold text-slate-600 tabular-nums">{group.equipmentSummary}</span>
        )}
      </header>
      {group.teams.length > 1 && (
        <div className="hidden sm:flex items-center justify-center px-[24%] -mb-1 relative" aria-hidden="true">
          <div className={`w-full h-2.5 border-t-2 border-x-2 rounded-t-sm ${theme.chainBorderClass}`} />
          <span className={`absolute -top-2 p-0.5 rounded-full bg-white shadow-2xs ${theme.chainTextClass}`}>
            <Link2 size={10} />
          </span>
        </div>
      )}

      <div className={group.teams.length > 1 ? 'flex items-stretch gap-1 sm:block' : 'grid grid-cols-1 gap-3'}>
        <div className={group.teams.length > 1 ? 'flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2.5' : 'contents'}>
          {group.teams.map(({ team, flatIndex }) => (
            <PairingTeamCard
              key={team.id}
              team={team}
              index={flatIndex}
              boatDefinitions={boatDefinitions}
              groupTheme={theme}
              isGroupLinked={isLinked}
              unitLabel={unitLabel}
              unitDefinite={unitDefinite}
              hideBuddyBanner
              swapSource={swapSource}
              deletingItems={deletingItems}
              canViewMedical={canViewMedical}
              canViewPhones={canViewPhones}
              onUpdateBoatType={onUpdateBoatType}
              onOpenAddMember={onOpenAddMember}
              onDeleteTeam={onDeleteTeam}
              onRemoveMember={onRemoveMember}
              onSwapClick={onSwapClick}
              onInspectContact={onInspectContact}
            />
          ))}
        </div>
        {group.teams.length > 1 && (
          <div className="w-3.5 sm:hidden shrink-0 my-5 relative flex items-center justify-center" aria-hidden="true">
            <div className={`w-2.5 h-full border-y-2 border-l-2 rounded-l-sm ${theme.chainBorderClass}`} />
            <span className={`absolute p-0.5 rounded-full bg-white shadow-2xs ${theme.chainTextClass}`}>
              <Link2 size={10} />
            </span>
          </div>
        )}
      </div>
    </section>
  );
};
