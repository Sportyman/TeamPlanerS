import { useEffect, useRef } from 'react';
import { useAppStore } from '../store';
import { ClubID } from '../types';
import {
  buildSessionFingerprint,
  isClubSessionSyncBlocked,
  saveClubSessionToCloud,
  subscribeToClubSession,
} from '../services/sessionCloudSync';
import { addLog } from '../services/logging/systemLogger';

const SAVE_DEBOUNCE_MS = 900;

export const useSessionCloudSync = (clubId: ClubID | null, userUid?: string, enabled = false): void => {
  const session = useAppStore((s) => (clubId ? s.sessions[clubId] : undefined));
  const applyCloudSession = useAppStore((s) => s.applyCloudSession);

  const hydratedClubRef = useRef<string | null>(null);
  const lastSyncedFpRef = useRef<Map<string, string>>(new Map());
  const localEditedAtRef = useRef<Map<string, number>>(new Map());
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || !clubId || !userUid || isClubSessionSyncBlocked(clubId)) return;
    hydratedClubRef.current = null;

    const unsub = subscribeToClubSession(clubId, (remote) => {
      const firstCloudEvent = hydratedClubRef.current !== clubId;
      hydratedClubRef.current = clubId;

      const currentLocal = useAppStore.getState().sessions[clubId];
      const localFp = buildSessionFingerprint(currentLocal);

      if (!remote) {
        if (firstCloudEvent && currentLocal && (currentLocal.presentPersonIds.length > 0 || currentLocal.teams.length > 0)) {
          lastSyncedFpRef.current.set(clubId, '');
          saveClubSessionToCloud(clubId, currentLocal, userUid).then((ok) => {
            if (ok) lastSyncedFpRef.current.set(clubId, localFp);
          });
        } else {
          lastSyncedFpRef.current.set(clubId, localFp);
        }
        return;
      }

      const remoteFp = buildSessionFingerprint(remote.session);
      if (remoteFp === localFp) {
        lastSyncedFpRef.current.set(clubId, remoteFp);
        return;
      }

      const localEditedAt = localEditedAtRef.current.get(clubId) || 0;
      const localIsEmpty = !currentLocal || (currentLocal.presentPersonIds.length === 0 && currentLocal.teams.length === 0);
      if (localIsEmpty || remote.updatedAtMs >= localEditedAt) {
        lastSyncedFpRef.current.set(clubId, remoteFp);
        applyCloudSession(clubId, remote.session);
        addLog(`Applied live session update from cloud for ${clubId}`, 'SYNC');
      }
    });

    return () => {
      unsub();
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [clubId, userUid, enabled, applyCloudSession]);

  useEffect(() => {
    if (!enabled || !clubId || !userUid || !session || isClubSessionSyncBlocked(clubId)) return;
    if (hydratedClubRef.current !== clubId) return;

    const fp = buildSessionFingerprint(session);
    if (lastSyncedFpRef.current.get(clubId) === fp) return;

    localEditedAtRef.current.set(clubId, Date.now());
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      const latest = useAppStore.getState().sessions[clubId];
      if (!latest) return;
      const latestFp = buildSessionFingerprint(latest);
      if (lastSyncedFpRef.current.get(clubId) === latestFp) return;
      saveClubSessionToCloud(clubId, latest, userUid).then((ok) => {
        if (ok) lastSyncedFpRef.current.set(clubId, latestFp);
      });
    }, SAVE_DEBOUNCE_MS);
  }, [clubId, userUid, enabled, session]);
};
