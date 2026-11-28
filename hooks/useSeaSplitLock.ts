import { useCallback, useEffect, useState } from 'react';

const LEGACY_LOCK_KEY = 'etgarim_sea_unlock_at';
const LEGACY_SESSION_KEY = 'etgarim_sea_session_open';

const isBypassHashRoute = (): boolean => {
  const hash = window.location.hash || '';
  return hash.startsWith('#/join/') || hash.startsWith('#/share');
};

// Testing mode: do not persist or remember prior unlocks across opens/reloads
export const useSeaSplitLock = () => {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => isBypassHashRoute());
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_LOCK_KEY);
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
    } catch {
      // Ignore storage failures
    }
  }, []);

  useEffect(() => {
    const onHash = () => {
      if (isBypassHashRoute()) {
        setIsUnlocked(true);
      }
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted && !isBypassHashRoute()) {
        setIsUnlocked(false);
        setResetSignal((prev) => prev + 1);
      }
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  const unlock = useCallback(() => {
    setIsUnlocked(true);
  }, []);

  const lockNow = useCallback(() => {
    setIsUnlocked(false);
    setResetSignal((prev) => prev + 1);
  }, []);

  return {
    showSplash: !isUnlocked,
    resetSignal,
    unlock,
    lockNow,
  };
};
