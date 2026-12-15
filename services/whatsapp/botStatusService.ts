import { doc, getDocFromServer, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { db } from '../../firebase';
import { BotStatusInfo } from '../../types/whatsapp';
import { toTimestampMs } from './pollFormatting';

export const BOT_HEARTBEAT_TTL_MS = 3 * 60 * 1000;

const BOT_STATUS_DOC = () => doc(db, 'bot_metadata', 'status');

const extractLastSeenMs = (data: Record<string, unknown>): number | null => {
  const candidates = [
    data.lastHeartbeatMs,
    data.heartbeatAtMs,
    data.lastSeenMs,
    data.updatedAtMs,
    data.heartbeatAt,
    data.lastHeartbeat,
    data.lastSeen,
    data.updatedAt,
    data.timestamp,
  ];
  let best = 0;
  for (const val of candidates) {
    const ms = toTimestampMs(val);
    if (ms > best) best = ms;
  }
  return best > 0 ? best : null;
};

export const resolveBotStatus = (
  data: Record<string, unknown> | null | undefined,
  nowMs: number = Date.now()
): BotStatusInfo => {
  if (!data) {
    return { state: 'UNKNOWN', lastSeenMs: null, detail: 'missing_status_doc' };
  }

  const lastSeenMs = extractLastSeenMs(data);
  const rawState = typeof data.status === 'string'
    ? data.status.toLowerCase().trim()
    : typeof data.state === 'string'
    ? data.state.toLowerCase().trim()
    : '';
  const explicitOffline =
    data.online === false ||
    data.connected === false ||
    data.isOnline === false ||
    ['offline', 'disconnected', 'stopped', 'down', 'error'].includes(rawState);

  if (explicitOffline) {
    return { state: 'OFFLINE', lastSeenMs };
  }

  if (lastSeenMs !== null) {
    const isFresh = nowMs - lastSeenMs <= BOT_HEARTBEAT_TTL_MS;
    return { state: isFresh ? 'ONLINE' : 'OFFLINE', lastSeenMs };
  }

  const explicitOnline =
    data.online === true ||
    data.connected === true ||
    data.isOnline === true ||
    ['online', 'connected', 'ready', 'active'].includes(rawState);

  if (explicitOnline) {
    return { state: 'ONLINE', lastSeenMs: null };
  }

  return { state: 'UNKNOWN', lastSeenMs: null };
};

export const formatRelativeHebrewTime = (tsMs: number, nowMs: number = Date.now()): string => {
  const diffSec = Math.max(0, Math.floor((nowMs - tsMs) / 1000));
  if (diffSec < 60) return `לפני ${diffSec} שנ׳`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `לפני ${diffMin} דק׳`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `לפני ${diffHours} שע׳`;
  return new Date(tsMs).toLocaleDateString('he-IL');
};

export const formatBotStatusTooltip = (info: BotStatusInfo, nowMs: number = Date.now()): string => {
  if (info.state === 'ONLINE') {
    const seen = info.lastSeenMs ? ` · נראה ${formatRelativeHebrewTime(info.lastSeenMs, nowMs)}` : '';
    return `בוט וואטסאפ אונליין${seen} · לחץ לסנכרון`;
  }
  if (info.state === 'OFFLINE') {
    const seen = info.lastSeenMs ? ` · פעיל לאחרונה ${formatRelativeHebrewTime(info.lastSeenMs, nowMs)}` : '';
    return `בוט וואטסאפ אופליין${seen} · לחץ לסנכרון`;
  }
  return 'לא מתקבל חיווי חי מהבוט (bot_metadata/status) · לחץ לסנכרון';
};

export const subscribeToBotStatus = (
  onUpdate: (raw: Record<string, unknown> | null, detail?: string) => void
): Unsubscribe => {
  return onSnapshot(
    BOT_STATUS_DOC(),
    (snap) => {
      onUpdate(snap.exists() ? (snap.data() as Record<string, unknown>) : null);
    },
    (err) => {
      onUpdate(null, err?.code || 'unavailable');
    }
  );
};

export const fetchBotStatusOnce = async (): Promise<{
  raw: Record<string, unknown> | null;
  detail?: string;
}> => {
  try {
    const snap = await getDocFromServer(BOT_STATUS_DOC());
    return { raw: snap.exists() ? (snap.data() as Record<string, unknown>) : null };
  } catch (err) {
    const code = (err as { code?: string })?.code || 'unavailable';
    return { raw: null, detail: code };
  }
};
