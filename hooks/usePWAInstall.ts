import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallPlatform = 'IOS' | 'ANDROID' | 'DESKTOP';

let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedListenersBound = false;
const promptSubscribers = new Set<(prompt: BeforeInstallPromptEvent | null) => void>();
const installedSubscribers = new Set<() => void>();

const detectInstalledMode = (): boolean => {
  if (typeof window === 'undefined') return false;
  const displayModes = ['standalone', 'window-controls-overlay', 'minimal-ui'];
  const matchesDisplay = displayModes.some((mode) =>
    window.matchMedia?.(`(display-mode: ${mode})`).matches
  );
  const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  const androidTwa = typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
  return matchesDisplay || iosStandalone || androidTwa;
};

const detectPlatform = (): { isIOS: boolean; isAndroid: boolean; platform: InstallPlatform } => {
  if (typeof window === 'undefined') return { isIOS: false, isAndroid: false, platform: 'DESKTOP' };
  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS =
    /iphone|ipad|ipod/.test(ua) ||
    (ua.includes('macintosh') && window.navigator.maxTouchPoints > 1);
  const isAndroid = /android/.test(ua);
  const platform: InstallPlatform = isIOS ? 'IOS' : isAndroid ? 'ANDROID' : 'DESKTOP';
  return { isIOS, isAndroid, platform };
};

const ensureGlobalInstallListeners = () => {
  if (sharedListenersBound || typeof window === 'undefined') return;
  sharedListenersBound = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    sharedDeferredPrompt = e as BeforeInstallPromptEvent;
    promptSubscribers.forEach((cb) => cb(sharedDeferredPrompt));
  });

  window.addEventListener('appinstalled', () => {
    sharedDeferredPrompt = null;
    promptSubscribers.forEach((cb) => cb(null));
    installedSubscribers.forEach((cb) => cb());
  });
};

ensureGlobalInstallListeners();

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(sharedDeferredPrompt);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectInstalledMode());
  const [{ isIOS, isAndroid, platform }] = useState(() => detectPlatform());

  useEffect(() => {
    ensureGlobalInstallListeners();
    setDeferredPrompt(sharedDeferredPrompt);
    setIsInstalled(detectInstalledMode());

    const onPromptChange = (next: BeforeInstallPromptEvent | null) => setDeferredPrompt(next);
    const onInstalled = () => setIsInstalled(true);
    promptSubscribers.add(onPromptChange);
    installedSubscribers.add(onInstalled);

    const media = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayChange = () => setIsInstalled(detectInstalledMode());
    media?.addEventListener?.('change', onDisplayChange);

    return () => {
      promptSubscribers.delete(onPromptChange);
      installedSubscribers.delete(onInstalled);
      media?.removeEventListener?.('change', onDisplayChange);
    };
  }, []);

  const install = async () => {
    const activePrompt = deferredPrompt || sharedDeferredPrompt;
    if (!activePrompt) return false;
    await activePrompt.prompt();
    const { outcome } = await activePrompt.userChoice;
    if (outcome === 'accepted') {
      sharedDeferredPrompt = null;
      promptSubscribers.forEach((cb) => cb(null));
      setIsInstalled(true);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isAndroid,
    platform,
    install,
  };
}
