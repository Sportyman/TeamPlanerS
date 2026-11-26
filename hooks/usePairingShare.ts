import { useCallback, useState } from 'react';
import { Club, Team } from '../types';
import { computeNextClubSession } from '../services/scheduleService';
import { createEphemeralShare } from '../services/share/ephemeralShareService';

export const usePairingShare = (params: {
  activeClub: string | null;
  teams: Team[];
  clubs: Club[];
  boatLabels: Record<string, string>;
  onNotify?: (msg: string, type?: 'INFO' | 'SUCCESS' | 'WARN') => void;
}) => {
  const { activeClub, teams, clubs, boatLabels, onNotify } = params;
  const [isSharing, setIsSharing] = useState(false);

  const createShareUrl = useCallback(async (): Promise<string | null> => {
    if (!activeClub || isSharing) return null;
    setIsSharing(true);
    try {
      const activeClubObj = clubs.find((c) => c.id === activeClub) || null;
      const upcoming = computeNextClubSession(activeClubObj);
      const { shareId } = await createEphemeralShare({
        clubId: activeClub,
        teams,
        club: activeClubObj,
        upcoming,
        boatLabels,
      });
      return `${window.location.origin}${window.location.pathname}#/share/${shareId}`;
    } catch {
      onNotify?.('שגיאה ביצירת קישור שיתוף מאובטח', 'WARN');
      return null;
    } finally {
      setIsSharing(false);
    }
  }, [activeClub, isSharing, clubs, teams, boatLabels, onNotify]);

  return { createShareUrl, isSharing };
};
