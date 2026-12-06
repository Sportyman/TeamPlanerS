import React from 'react';
import { Person, Role } from '../../types';
import { ResolvedPollSummary } from '../../types/whatsapp';
import { AttendancePersonCard } from './AttendancePersonCard';
import {
  CATEGORY_BUCKET_META,
  ParticipantCategoryKey,
  getOrderedCategoryBuckets,
} from '../../services/session/attendanceGrouping';

interface AttendanceCategorySectionProps {
  people: Person[];
  isPresent: boolean;
  categoryOrder: [ParticipantCategoryKey, ParticipantCategoryKey];
  flashIds: Set<string>;
  notInWhatsAppIds?: Set<string>;
  summary: ResolvedPollSummary | null;
  hideFirstHeader?: boolean;
  showSkipper: boolean;
  showAttendanceCount: boolean;
  tagsPlaceholder?: string;
  canViewPhones: boolean;
  canViewMedical: boolean;
  onInspectContact: (person: Person) => void;
  onToggle: (id: string) => void;
  onQuickSave: (person: Person, role: Role, isSkipper: boolean, tags: string[], preferredBoatType?: string, nextName?: string) => Promise<void>;
}

export const AttendanceCategorySection: React.FC<AttendanceCategorySectionProps> = ({
  people, isPresent, categoryOrder, flashIds, notInWhatsAppIds, summary,
  hideFirstHeader = false,
  showSkipper, showAttendanceCount, tagsPlaceholder, canViewPhones, canViewMedical,
  onInspectContact, onToggle, onQuickSave,
}) => {
  const buckets = getOrderedCategoryBuckets(people, categoryOrder);

  return (
    <div className="space-y-3">
      {buckets.map((bucket, idx) => {
        const meta = CATEGORY_BUCKET_META[bucket.key];
        const showHeader = !(hideFirstHeader && idx === 0);
        return (
          <div key={bucket.key} className="space-y-1.5">
            {showHeader && (
              <div className="flex items-center gap-2 px-0.5">
                <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`} aria-hidden="true" />
                <span className="text-xs font-extrabold text-slate-700 whitespace-nowrap tabular-nums">
                  {meta.title} ({bucket.items.length})
                </span>
                <div className="h-px bg-sky-100/90 flex-1" />
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {bucket.items.map((person) => (
                <AttendancePersonCard
                  key={person.id}
                  person={person}
                  isPresent={isPresent}
                  isLiveFlash={flashIds.has(person.id)}
                  notInWhatsAppGroup={notInWhatsAppIds?.has(person.id)}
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
