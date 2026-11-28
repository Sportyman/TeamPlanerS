import { db } from '../../firebase';
import {
  doc, updateDoc, setDoc, deleteDoc, collection, getDocs, getDocsFromServer, arrayUnion, arrayRemove,
} from 'firebase/firestore';
import { Club } from '../../types';
import { addLog } from '../syncService';
import { withTimeout } from '../firestoreTimeout';

export const LEGACY_MOCK_UIDS = new Set([
  'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8', 'k9', 'k10',
  's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10',
]);

export const isLegacyMockId = (uid: string): boolean =>
  LEGACY_MOCK_UIDS.has(uid) || uid.startsWith('dev-user-');

export const canModifyAdmin = (targetEmail: string, protectedAdmins: string[]): boolean => {
  const normalizedTarget = targetEmail.toLowerCase().trim();
  return !protectedAdmins.some((a) => a.toLowerCase().trim() === normalizedTarget);
};

export const addSuperAdminToCloud = async (email: string) => {
  const configRef = doc(db, 'config', 'global');
  const normalizedEmail = email.toLowerCase().trim();
  await updateDoc(configRef, { superAdmins: arrayUnion(normalizedEmail) });
  addLog(`Super Admin added: ${normalizedEmail}`);
  return true;
};

export const removeSuperAdminFromCloud = async (email: string, protectedAdmins: string[]) => {
  if (!canModifyAdmin(email, protectedAdmins)) {
    throw new Error('Cannot remove a protected original admin.');
  }
  const configRef = doc(db, 'config', 'global');
  const normalizedEmail = email.toLowerCase().trim();
  await updateDoc(configRef, { superAdmins: arrayRemove(normalizedEmail) });
  addLog(`Super Admin removed: ${normalizedEmail}`);
  return true;
};

export const saveClubLabelToCloud = async (
  clubId: string,
  label: string,
  defaultSchedule?: Club['defaultSchedule']
): Promise<void> => {
  const payload: Record<string, any> = {
    label: label.trim(),
    isDeleted: false,
    updatedAt: new Date().toISOString(),
  };
  if (defaultSchedule) {
    const cleanSched: Record<string, any> = {
      dayOfWeek: defaultSchedule.dayOfWeek,
      startTime: defaultSchedule.startTime,
      locationName: defaultSchedule.locationName || '',
    };
    if (defaultSchedule.endTime) cleanSched.endTime = defaultSchedule.endTime;
    if (defaultSchedule.locationId) cleanSched.locationId = defaultSchedule.locationId;
    if (typeof defaultSchedule.areaLabel === 'string' && defaultSchedule.areaLabel.trim()) {
      cleanSched.areaLabel = defaultSchedule.areaLabel.trim();
    }
    if (typeof defaultSchedule.lat === 'number' && Number.isFinite(defaultSchedule.lat)) cleanSched.lat = defaultSchedule.lat;
    if (typeof defaultSchedule.lng === 'number' && Number.isFinite(defaultSchedule.lng)) cleanSched.lng = defaultSchedule.lng;
    payload.defaultSchedule = cleanSched;
  }
  await setDoc(doc(db, 'clubs', clubId), payload, { merge: true });
};

export const markClubDeletedInCloud = async (clubId: string): Promise<void> => {
  await setDoc(doc(db, 'clubs', clubId), {
    isDeleted: true,
    updatedAt: new Date().toISOString(),
  }, { merge: true });
};

export const fetchCloudClubsCatalog = async (): Promise<{ clubs: Club[]; deletedIds: string[] }> => {
  const colRef = collection(db, 'clubs');
  const snap = await withTimeout(getDocsFromServer(colRef), 5500, 'fetchCloudClubsCatalog')
    .catch((err) => {
      addLog(`fetchCloudClubsCatalog server fallback to cache: ${err?.code || err?.message || err}`, 'WARN');
      return withTimeout(getDocs(colRef), 3000, 'fetchCloudClubsCatalog cache');
    });
  const clubs: Club[] = [];
  const deletedIds: string[] = [];
  snap.docs.forEach((d) => {
    const data = d.data();
    if (d.id === 'shared_locations_catalog' || d.id === '__SHARED_LOCATIONS__' || data.isSystemCatalog) return;
    if (data.isDeleted) {
      deletedIds.push(d.id);
    } else if (typeof data.label === 'string' && data.label.trim()) {
      clubs.push({
        id: d.id,
        label: data.label.trim(),
        defaultSchedule: data.defaultSchedule || undefined,
        sessionOverride: data.sessionOverride || null,
        weatherConfig: data.weatherConfig || undefined,
        showAttendanceCount: Boolean(data.showAttendanceCount),
      });
    }
  });
  return { clubs, deletedIds };
};

export const purgeLegacyMockMemberships = async (): Promise<number> => {
  const snap = await getDocsFromServer(collection(db, 'memberships')).catch(() => getDocs(collection(db, 'memberships')));
  const toDelete = snap.docs.filter((d) => {
    const uid = String(d.data().uid || '');
    return isLegacyMockId(uid);
  });
  await Promise.all(toDelete.map((d) => deleteDoc(d.ref)));
  addLog(`Purged ${toDelete.length} legacy mock memberships`, 'SYNC');
  return toDelete.length;
};

export const syncStrandedLocalClubsToCloud = async (
  localClubs: Club[],
  cloudClubs: Club[],
  deletedIds: string[]
): Promise<Club[]> => {
  const cloudSet = new Set(cloudClubs.map((c) => c.id));
  const deletedSet = new Set(deletedIds);
  const stranded = localClubs.filter(
    (c) => c.id.startsWith('CLUB-') && !cloudSet.has(c.id) && !deletedSet.has(c.id)
  );
  if (stranded.length === 0) return cloudClubs;
  const merged = [...cloudClubs];
  for (const club of stranded) {
    try {
      await saveClubLabelToCloud(club.id, club.label, club.defaultSchedule);
      merged.push(club);
      addLog(`Synced local club "${club.label}" (${club.id}) to cloud`, 'SYNC');
    } catch (err) {
      addLog(`Failed to sync local club ${club.id}: ${err}`, 'WARN');
    }
  }
  return merged;
};
