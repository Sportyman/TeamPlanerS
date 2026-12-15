import React from 'react';
import { Cloud, RefreshCw } from 'lucide-react';
import { BotStatusInfo } from '../../types/whatsapp';
import { formatBotStatusTooltip } from '../../services/whatsapp/botStatusService';

interface CloudSyncBotButtonProps {
  isSyncing: boolean;
  botStatus: BotStatusInfo;
  nowMs: number;
  onSync: () => void;
}

const STATUS_STYLE = {
  ONLINE: {
    dot: 'bg-emerald-500 animate-pulse',
    cloud: 'text-emerald-600',
    desktopLabel: 'בוט אונליין',
    mobileLabel: 'אונליין',
    text: 'text-emerald-700',
  },
  OFFLINE: {
    dot: 'bg-rose-500',
    cloud: 'text-rose-500',
    desktopLabel: 'בוט אופליין',
    mobileLabel: 'אופליין',
    text: 'text-rose-700',
  },
  UNKNOWN: {
    dot: 'bg-amber-400',
    cloud: 'text-slate-500',
    desktopLabel: 'סנכרן · בוט ?',
    mobileLabel: 'בוט ?',
    text: 'text-slate-600',
  },
} as const;

export const CloudSyncBotButton: React.FC<CloudSyncBotButtonProps> = ({
  isSyncing,
  botStatus,
  nowMs,
  onSync,
}) => {
  const style = STATUS_STYLE[botStatus.state];
  const tooltip = formatBotStatusTooltip(botStatus, nowMs);

  return (
    <button
      type="button"
      onClick={onSync}
      disabled={isSyncing}
      title={tooltip}
      aria-label={tooltip}
      className="min-h-[40px] flex items-center gap-1.5 px-2.5 sm:px-3 rounded-xl tile-3d text-xs font-bold text-slate-700 whitespace-nowrap"
    >
      <span className="relative inline-flex items-center justify-center shrink-0">
        {isSyncing ? (
          <RefreshCw size={14} className="animate-spin text-brand-600" />
        ) : (
          <Cloud size={15} className={style.cloud} />
        )}
        <span
          aria-hidden="true"
          className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ring-2 ring-white ${style.dot}`}
        />
      </span>
      <span className={`sm:hidden text-[11px] font-extrabold ${isSyncing ? 'text-brand-700' : style.text}`}>
        {isSyncing ? 'מסנכרן' : style.mobileLabel}
      </span>
      <span className={`hidden sm:inline ${isSyncing ? 'text-brand-700' : style.text}`}>
        {isSyncing ? 'מסנכרן...' : style.desktopLabel}
      </span>
    </button>
  );
};
