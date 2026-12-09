import React from 'react';
import { BellRing, Check, ChevronLeft } from 'lucide-react';
import { VoteChangeAlert } from '../../types/whatsapp';

interface GlobalVoteAlertsBarProps {
  alerts: VoteChangeAlert[];
  hasPairingBoard: boolean;
  onGoToBoard: () => void;
  onClear: () => void;
}

export const GlobalVoteAlertsBar: React.FC<GlobalVoteAlertsBarProps> = ({
  alerts,
  hasPairingBoard,
  onGoToBoard,
  onClear,
}) => {
  if (alerts.length === 0) return null;

  const previewNames = alerts
    .slice(0, 2)
    .map((a) => a.displayName)
    .join(', ');
  const extraCount = alerts.length > 2 ? ` +${alerts.length - 2}` : '';

  return (
    <div className="mb-4 px-3.5 py-2.5 rounded-2xl border border-amber-300 bg-amber-50/90 shadow-xs flex items-center justify-between gap-2.5 flex-wrap print:hidden">
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <span className="relative shrink-0 text-amber-700">
          <BellRing size={17} />
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
        </span>
        <div className="min-w-0 text-xs leading-snug">
          <span className="font-black text-amber-950">
            ישנן {alerts.length} הצבעות חדשות שטרם טופלו
          </span>
          {previewNames && (
            <span className="text-amber-800 mr-1.5 font-semibold truncate">
              ({previewNames}{extraCount})
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onGoToBoard}
          className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold flex items-center gap-1 whitespace-nowrap min-h-[34px]"
        >
          <span>{hasPairingBoard ? 'ללוח השיבוצים' : 'טפל בהצבעות'}</span>
          <ChevronLeft size={14} />
        </button>
        <button
          type="button"
          onClick={onClear}
          className="px-2.5 py-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-xs font-bold flex items-center gap-1 whitespace-nowrap min-h-[34px]"
        >
          <Check size={13} />
          <span>סמן שטופל</span>
        </button>
      </div>
    </div>
  );
};
