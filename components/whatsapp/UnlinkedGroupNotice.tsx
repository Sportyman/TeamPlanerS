import React from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, RefreshCw, Settings2 } from 'lucide-react';
import { GroupLinkSelect } from './GroupLinkSelect';

interface UnlinkedGroupNoticeProps {
  availableGroups: string[];
  onLinkGroup: (groupName: string) => Promise<void>;
  onRetry: () => void;
}

export const UnlinkedGroupNotice: React.FC<UnlinkedGroupNoticeProps> = ({
  availableGroups,
  onLinkGroup,
  onRetry,
}) => (
  <div className="border border-amber-200 rounded-2xl p-4 bg-amber-50/70 space-y-2.5 print:hidden">
    <div className="flex items-center justify-between gap-3 flex-wrap text-xs">
      <div className="flex items-center gap-2 font-bold text-amber-900 min-w-0">
        <MessageSquare size={16} className="text-amber-700 shrink-0" />
        <span>כדי להציג סקרים וחברים רק עבור חוג זה, יש לשייך קבוצת וואטסאפ לחוג:</span>
      </div>
      <Link to="/app/whatsapp/pairing" className="text-brand-700 font-bold hover:underline flex items-center gap-1 whitespace-nowrap">
        <Settings2 size={13} /> <span>דף שיוך קבוצה</span>
      </Link>
    </div>
    {availableGroups.length > 0 ? (
      <GroupLinkSelect groups={availableGroups} onLink={onLinkGroup} />
    ) : (
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-amber-800">
          לא נמצאו עדיין קבוצות זמינות מהבוט. הפעל את הבוט ולחץ על ״בדוק שוב״.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-bold text-amber-900 hover:bg-amber-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <RefreshCw size={13} /> <span>בדוק שוב</span>
        </button>
      </div>
    )}
  </div>
);
