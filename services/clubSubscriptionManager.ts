interface ManagedEntry {
  refCount: number;
  start: () => () => void;
  unsubscribe: () => void;
  releaseTimer: number | null;
}

const DEFAULT_RELEASE_GRACE_MS = 8000;
const activeSubscriptions = new Map<string, ManagedEntry>();
const hydratedClubKeys = new Set<string>();

export const hasHydratedClubSubscription = (key: string): boolean => hydratedClubKeys.has(key);

export const markClubSubscriptionHydrated = (key: string): void => {
  hydratedClubKeys.add(key);
};

export const acquireManagedSubscription = (
  key: string,
  start: () => () => void,
  graceMs: number = DEFAULT_RELEASE_GRACE_MS
): (() => void) => {
  let entry = activeSubscriptions.get(key);
  if (entry) {
    if (entry.releaseTimer !== null) {
      window.clearTimeout(entry.releaseTimer);
      entry.releaseTimer = null;
    }
    entry.refCount += 1;
  } else {
    entry = {
      refCount: 1,
      start,
      unsubscribe: start(),
      releaseTimer: null,
    };
    activeSubscriptions.set(key, entry);
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = activeSubscriptions.get(key);
    if (!current) return;
    current.refCount = Math.max(0, current.refCount - 1);
    if (current.refCount === 0 && current.releaseTimer === null) {
      current.releaseTimer = window.setTimeout(() => {
        const latest = activeSubscriptions.get(key);
        if (latest && latest.refCount === 0) {
          activeSubscriptions.delete(key);
          try {
            latest.unsubscribe();
          } catch {
            // ignore teardown errors
          }
        }
      }, graceMs);
    }
  };
};

export const restartManagedSubscription = (key: string): void => {
  const entry = activeSubscriptions.get(key);
  if (!entry) return;
  try {
    entry.unsubscribe();
  } catch {
    // ignore teardown errors
  }
  entry.unsubscribe = entry.start();
};

export const clearManagedSubscriptions = (): void => {
  activeSubscriptions.forEach((entry) => {
    if (entry.releaseTimer !== null) window.clearTimeout(entry.releaseTimer);
    try {
      entry.unsubscribe();
    } catch {
      // ignore teardown errors
    }
  });
  activeSubscriptions.clear();
  hydratedClubKeys.clear();
};
