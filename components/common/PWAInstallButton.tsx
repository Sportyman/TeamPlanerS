import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { InstallPlatform, usePWAInstall } from '../../hooks/usePWAInstall';
import { PWAInstallGuideModal } from './PWAInstallGuideModal';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'menu';
  onAfterTrigger?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  onAfterTrigger,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, platform, install } = usePWAInstall();
  const [guidePlatform, setGuidePlatform] = useState<InstallPlatform | null>(null);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS && !isAndroid) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAfterTrigger?.();
      return;
    }
    setGuidePlatform(platform);
  };

  return (
    <>
      {variant === 'menu' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[44px] px-3 py-2.5 rounded-xl font-bold text-sm text-brand-700 bg-sky-50/80 hover:bg-sky-100 flex items-center gap-3 transition-colors text-right"
        >
          <Smartphone size={18} className="text-brand-600 shrink-0" />
          <span>התקנה למסך הבית</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title="התקן אפליקציה למסך הבית"
          aria-label="התקן אפליקציה למסך הבית"
          className="min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap shrink-0"
        >
          <Download size={14} className="shrink-0" />
          <span>התקן אפליקציה</span>
        </button>
      )}

      <PWAInstallGuideModal
        platform={guidePlatform}
        onClose={() => {
          setGuidePlatform(null);
          onAfterTrigger?.();
        }}
      />
    </>
  );
};
