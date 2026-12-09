import { db } from '../firebase';
import { doc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { BoatDefinition, ClubID } from '../types';
import { KAYAK_DEFINITIONS, SAILING_DEFINITIONS } from '../mockData';
import { useAppStore } from '../store';
import { acquireManagedSubscription } from './clubSubscriptionManager';

export const getDefaultBoatDefs = (clubId: string, label = ''): BoatDefinition[] => {
  const combined = `${clubId} ${label}`.toLowerCase();
  if (clubId === 'SAILING' || combined.includes('שייט') || combined.includes('סונאר') || combined.includes('sailing')) {
    return SAILING_DEFINITIONS;
  }
  return KAYAK_DEFINITIONS;
};

export const saveClubBoatDefinitions = async (clubId: ClubID, defs: BoatDefinition[]): Promise<void> => {
  const store = useAppStore.getState();
  store.setClubBoatDefinitions(clubId, defs);
  await setDoc(
    doc(db, 'clubs', clubId),
    { boatDefinitions: defs, updatedAt: new Date().toISOString() },
    { merge: true }
  );
};

export const saveClubDisplaySettings = async (
  clubId: ClubID,
  showAttendanceCount: boolean
): Promise<void> => {
  const store = useAppStore.getState();
  store.setClubDisplaySettings(clubId, showAttendanceCount);
  await setDoc(
    doc(db, 'clubs', clubId),
    { showAttendanceCount, updatedAt: new Date().toISOString() },
    { merge: true }
  );
};

export const subscribeToClubBoatDefinitions = (clubId: ClubID, clubLabel = ''): Unsubscribe => {
  return acquireManagedSubscription(`club-boats:${clubId}`, () =>
    onSnapshot(doc(db, 'clubs', clubId), (snap) => {
      const data = snap.exists() ? snap.data() : null;
      const store = useAppStore.getState();
      const existing = store.clubSettings[clubId]?.boatDefinitions;
      const nextDefs =
        Array.isArray(data?.boatDefinitions) && data.boatDefinitions.length > 0
          ? (data.boatDefinitions as BoatDefinition[])
          : (!existing || existing.length === 0 ? getDefaultBoatDefs(clubId, clubLabel) : null);

      if (nextDefs && JSON.stringify(existing || []) !== JSON.stringify(nextDefs)) {
        store.setClubBoatDefinitions(clubId, nextDefs);
      }
      if (typeof data?.showAttendanceCount === 'boolean') {
        const currentClub = store.clubs.find((c) => c.id === clubId);
        if (currentClub && Boolean(currentClub.showAttendanceCount) !== data.showAttendanceCount) {
          store.setClubDisplaySettings(clubId, data.showAttendanceCount);
        }
      }
    }, () => {})
  );
};
