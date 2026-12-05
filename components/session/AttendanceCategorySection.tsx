import React from 'react';
import { Person, Role } from '../../types';
import { ResolvedPollSummary } from '../../types/whatsapp';
import { AttendancePersonCard } from './AttendancePersonCard';
import { ParticipantCategoryKey, splitPeopleByCategory } from '../../services/session/attendanceGrouping';

interface AttendanceCategorySectionProps {
  people: Person[];
  isPresent: boolean;
  categoryOrder: [ParticipantCategoryKey, ParticipantCategoryKey];
  flashIds: Set<string>;
  summary: ResolvedPollSummary | null;
  showSkipper: boolean;
  showAttendanceCount: boolean;
  tagsPlaceholder?: string;
  canViewPhones: boolean;
  canViewMedical: boolean;
  onInspectContact: (person: Person) => void;
  onToggle: (id: string) => void;
  onQuickSave: (person: Person, role: Role, isSkipper: boolean, tags: string[], preferredBoatType?: string) => Promise<void>;
}

const CATEGORY_META: Record<ParticipantCategoryKey | 'UNASSIGNED', { title: string; dotClass: string }> = {
  MEMBER: { title: 'חברים', dotClass: 'bg-sky-500' },
  VOLUNTEER: { title: 'מתנדבים', dotClass: 'bg-orange-500' },
  UNASSIGNED: { title: 'טרם שויך תפקיד', dotClass: 'bg-amber-500' },
};

export const AttendanceCategorySection: React.FC<AttendanceCategorySectionProps> = ({
  people, isPresent, categoryOrder, flashIds, summary,
  showSkipper, showAttendanceCount, tagsPlaceholder, canViewPhones, canViewMedical,
  onInspectContact, onToggle, onQuickSave,
}) => {
  const { members, volunteers, unassigned } = splitPeopleByCategory(people);

  const buckets: Array<{ key: ParticipantCategoryKey | 'UNASSIGNED'; items: Person[] }> = [
    ...categoryOrder.map((key) => ({ key, items: key === 'MEMBER' ? members : volunteers })),
    ...(unassigned.length > 0 ? [{ key: 'UNASSIGNED' as const, items: unassigned }] : []),
  ].filter((b) => b.items.length > 0);

  return (
    <div className="space-y-4">
      {buckets.map((bucket) => {
        const meta = CATEGORY_META[bucket.key];
        return (
          <div key={bucket.key} className="space-y-2">
            <div className="flex items-center gap-2 px-0.5">
              <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`} aria-hidden="true" />
              <span className="text-xs font-extrabold text-slate-700 whitespace-nowrap tabular-nums">
                {meta.title} ({bucket.items.length})
              </span>
              <div className="h-px bg-sky-100/90 flex-1" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {bucket.items.map((person) => (
                <AttendancePersonCard
                  key={person.id}
                  person={person}
                  isPresent={isPresent}
                  isLiveFlash={flashIds.has(person.id)}
                  pollStatus={summary?.personStatusMap[person.id]}
                  showSkipper={showSkipper}
                  showAttendanceCount={showAttendanceCount}
                  tagsPlaceholder={tagsPlaceholder}
                  canViewPhones={canViewPhones}
                  canViewMedical={canViewMedical}
                  onInspectContact={onInspectContact}
                  onToggle={onToggle}
                  onQuickSave={onQuickSave}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
