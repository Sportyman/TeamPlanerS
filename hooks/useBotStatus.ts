import { useCallback, useEffect, useMemo, useState } from 'react';
import { BotStatusInfo } from '../types/whatsapp';
import {
  fetchBotStatusOnce,
  resolveBotStatus,
  subscribeToBotStatus,
} from '../services/whatsapp/botStatusService';

const TICK_INTERVAL_MS = 15_000;

export const useBotStatus = (enabled: boolean) => {
  const [rawDoc, setRawDoc] = useState<Record<string, unknown> | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | undefined>(undefined);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!enabled) {
      setRawDoc(null);
      setErrorDetail(undefined);
      return;
    }

    const unsub = subscribeToBotStatus((raw, detail) => {
      setRawDoc(raw);
      setErrorDetail(detail);
      setNowMs(Date.now());
    });

    const timer = window.setInterval(() => setNowMs(Date.now()), TICK_INTERVAL_MS);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, [enabled]);

  const refreshBotStatus = useCallback(async () => {
    if (!enabled) return;
    const res = await fetchBotStatusOnce();
    if (res.raw || res.detail) {
      setRawDoc(res.raw);
      setErrorDetail(res.detail);
      setNowMs(Date.now());
    }
  }, [enabled]);

  const statusInfo: BotStatusInfo = useMemo(() => {
    if (!enabled) return { state: 'UNKNOWN', lastSeenMs: null };
    const resolved = resolveBotStatus(rawDoc, nowMs);
    return errorDetail ? { ...resolved, detail: errorDetail } : resolved;
  }, [enabled, rawDoc, nowMs, errorDetail]);

  return { statusInfo, nowMs, refreshBotStatus };
};
