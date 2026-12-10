import React, { useState } from 'react';
import { Gender, Person, getRoleLabel } from '../../types';
import { X } from 'lucide-react';

interface PersonTagsAndHistoryProps {
  tags: string[];
  onChangeTags: (tags: string[]) => void;
  tagsPlaceholder: string;
  gender: Gender;
  usesSkippers: boolean;
  activityHistory?: Person['activityHistory'];
}

export const PersonTagsAndHistory: React.FC<PersonTagsAndHistoryProps> = ({
  tags,
  onChangeTags,
  tagsPlaceholder,
  gender,
  usesSkippers,
  activityHistory,
}) => {
  const [tagInput, setTagInput] = useState('');

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(tagInput.trim())) {
        onChangeTags([...tags, tagInput.trim()]);
      }
      setTagInput('');
    }
  };

  return (
    <>
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">תגיות</label>
        <div className="border rounded-lg p-2 flex flex-wrap gap-2 min-h-[42px]">
          {tags.map((t) => (
            <span key={t} className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs flex items-center gap-1">
              {t}
              <button type="button" onClick={() => onChangeTags(tags.filter((x) => x !== t))}>
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleAddTag}
            className="flex-1 outline-none text-sm min-w-[100px]"
            placeholder={tagsPlaceholder}
          />
        </div>
      </div>

      {activityHistory && activityHistory.length > 0 && (
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
          <div className="text-xs font-bold text-slate-700">היסטוריית פעילות ({activityHistory.length})</div>
          <div className="max-h-32 overflow-y-auto divide-y divide-slate-200/70 bg-white border border-slate-200 rounded-lg text-xs">
            {activityHistory.slice(0, 12).map((h, idx) => (
              <div key={`${h.date}_${idx}`} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800 truncate">
                  {getRoleLabel(h.role, gender)}
                  {usesSkippers && h.isSkipper ? ' · סקיפר' : ''}
                  {h.pollQuestion ? ` · ${h.pollQuestion}` : ''}
                </span>
                <span className="text-slate-500 tabular-nums shrink-0">{h.date}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
