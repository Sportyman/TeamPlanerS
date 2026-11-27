import { useCallback, useEffect, useState } from 'react';

const LOCK_STORAGE_KEY = 'etgarim_sea_unlock_at';
const SESSION_OPEN_KEY = 'etgarim_sea_session_open';
const UNLOCK_TTL_MS = 5 * 60 * 60 * 1000;

const isBypassHashRoute = (): boolean => {
  const hash = window.location.hash || '';
  return hash.startsWith('#/join/') || hash.startsWith('#/share');
};

const readInitialUnlocked = (): boolean => {
  if (isBypassHashRoute()) return true;
  try {
    const raw = localStorage.getItem(LOCK_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    const withinWindow = Date.now() - ts < UNLOCK_TTL_MS;
    const sessionAlive = sessionStorage.getItem(SESSION_OPEN_KEY) === '1';
    return withinWindow || sessionAlive;
  } catch {
    return false;
  }
};

export const useSeaSplitLock = () => {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => readInitialUnlocked());
  const [isSplitting, setIsSplitting] = useState(false);

  useEffect(() => {
    const onHash = () => {
      if (isBypassHashRoute()) {
        setIsUnlocked(true);
        setIsSplitting(false);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const unlock = useCallback(() => {
    if (isUnlocked || isSplitting) return;
    try {
      localStorage.setItem(LOCK_STORAGE_KEY, String(Date.now()));
      sessionStorage.setItem(SESSION_OPEN_KEY, '1');
    } catch {
      // Ignore storage failures
    }
    setIsSplitting(true);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      setIsUnlocked(true);
      setIsSplitting(false);
    }, reduced ? 120 : 720);
  }, [isUnlocked, isSplitting]);

  const lockNow = useCallback(() => {
    try {
      localStorage.removeItem(LOCK_STORAGE_KEY);
      sessionStorage.removeItem(SESSION_OPEN_KEY);
    } catch {
      // Ignore storage failures
    }
    setIsSplitting(false);
    setIsUnlocked(false);
  }, []);

  return {
    showSplash: !isUnlocked,
    isSplitting,
    unlock,
    lockNow,
  };
};
