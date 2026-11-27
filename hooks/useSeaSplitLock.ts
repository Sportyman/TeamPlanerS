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
  const [isSplitting, setIsSplitting] = useState(false);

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
        setIsSplitting(false);
      }
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted && !isBypassHashRoute()) {
        setIsSplitting(false);
        setIsUnlocked(false);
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
    if (isUnlocked || isSplitting) return;
    setIsSplitting(true);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      setIsUnlocked(true);
      setIsSplitting(false);
    }, reduced ? 120 : 760);
  }, [isUnlocked, isSplitting]);

  const lockNow = useCallback(() => {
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
