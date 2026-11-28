import { db } from '../firebase';
import {
  doc, getDoc, getDocFromServer, setDoc, deleteDoc, onSnapshot,
  collection, query, where, getDocs, getDocsFromServer, updateDoc,
} from 'firebase/firestore';
import { UserProfile, ClubMembership, MembershipStatus, AccessLevel } from '../types';
import { syncStaffIndexForUser } from './auth/accessGrantService';
import { addLog, sendNotificationToClub } from './syncService';
import { withTimeout } from './firestoreTimeout';

export const getMembershipId = (clubId: string, uid: string) => `${clubId}_${uid}`;

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const docRef = doc(db, 'profiles', uid);
    const docSnap = await withTimeout(getDocFromServer(docRef), 5500, 'getUserProfile')
      .catch((err) => {
        addLog(`getUserProfile server fallback to cache: ${err?.code || err?.message || err}`, 'WARN');
        return withTimeout(getDoc(docRef), 3000, 'getUserProfile cache');
      });
    return docSnap.exists() ? (docSnap.data() as UserProfile) : null;
  } catch (error) {
    addLog(`getUserProfile failed: ${error}`, 'ERROR');
    return null;
  }
};

export const saveUserProfile = async (profile: UserProfile): Promise<void> => {
  try {
    const docRef = doc(db, 'profiles', profile.uid);
    await setDoc(docRef, profile, { merge: true });
  } catch (error) {
    console.error('Error saving profile:', error);
    throw error;
  }
};

export const getUserMemberships = async (
  uid: string,
  meta?: { ok: boolean }
): Promise<ClubMembership[]> => {
  try {
    const q = query(collection(db, 'memberships'), where('uid', '==', uid));
    const querySnapshot = await withTimeout(getDocsFromServer(q), 5500, 'getUserMemberships')
      .catch((err) => {
        addLog(`getUserMemberships server fallback to cache: ${err?.code || err?.message || err}`, 'WARN');
        return withTimeout(getDocs(q), 3000, 'getUserMemberships cache');
      });
    if (meta) meta.ok = !querySnapshot.metadata.fromCache;
    return querySnapshot.docs.map((d) => d.data() as ClubMembership);
  } catch (error) {
    addLog(`getUserMemberships failed: ${error}`, 'ERROR');
    if (meta) meta.ok = false;
    return [];
  }
};

export const joinClub = async (membership: ClubMembership): Promise<void> => {
  try {
    const membershipId = getMembershipId(membership.clubId, membership.uid);
    const docRef = doc(db, 'memberships', membershipId);
    await setDoc(docRef, membership, { merge: true });
  } catch (error) {
    console.error('Error joining club:', error);
    throw error;
  }
};

export const removeClubMembership = async (clubId: string, uid: string): Promise<void> => {
  const membershipId = getMembershipId(clubId, uid);
  await deleteDoc(doc(db, 'memberships', membershipId));
};

export const subscribeToMembershipStatus = (
  clubId: string,
  uid: string,
  onChange: (membership: ClubMembership) => void
): (() => void) => {
  const membershipId = getMembershipId(clubId, uid);
  return onSnapshot(doc(db, 'memberships', membershipId), (snap) => {
    if (snap.exists()) {
      onChange(snap.data() as ClubMembership);
    }
  });
};

export const approveMembership = async (membershipId: string, updates: Partial<ClubMembership> = {}): Promise<void> => {
  try {
    const docRef = doc(db, 'memberships', membershipId);
    await updateDoc(docRef, {
      ...updates,
      status: MembershipStatus.ACTIVE,
      approvedAt: new Date().toISOString(),
    });
    const snap = await getDocFromServer(docRef);
    if (snap.exists()) {
      const data = snap.data();
      const grantedLevel = typeof data.accessLevel === 'number' ? data.accessLevel : AccessLevel.NONE;
      await syncStaffIndexForUser(data.uid, data.clubId, grantedLevel >= AccessLevel.STAFF);
      await sendNotificationToClub(data.clubId, 'חבר חדש אושר והצטרף לחוג', 'SUCCESS');
    }
  } catch (error) {
    console.error('Error in approveMembership service:', error);
    throw error;
  }
};
