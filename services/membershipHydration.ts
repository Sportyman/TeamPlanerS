import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Gender, Person, Role, UserProfile } from '../types';
import { isLegacyMockId } from './auth/superAdminService';
import { normalizePhone } from './whatsapp/contactFormatting';

const profileMemCache = new Map<string, UserProfile | null>();

export const clearProfileMemCache = () => {
  profileMemCache.clear();
};

export interface HydratePeopleOptions {
  includeSensitive?: boolean;
  isSuperAdmin?: boolean;
}

export const hydratePeopleFromMemberships = async (
  memberships: any[],
  options: HydratePeopleOptions = {}
): Promise<Person[]> => {
  const { includeSensitive = false, isSuperAdmin = false } = options;
  const currentUid = auth.currentUser?.uid;
  const realMemberships = memberships.filter((ms: any) => !isLegacyMockId(String(ms.uid || '')));

  return Promise.all(
    realMemberships.map(async (ms: any) => {
      const uid = String(ms.uid || '');
      const canReadProfile = Boolean(uid && (isSuperAdmin || includeSensitive || uid === currentUid));
      const skipProfileLookup =
        !canReadProfile || uid.startsWith('wa_') || uid.startsWith('guest_') || uid.includes('@');

      let profile: UserProfile | null = skipProfileLookup ? null : (profileMemCache.get(uid) ?? null);
      if (!skipProfileLookup && !profileMemCache.has(uid)) {
        try {
          const profileSnap = await getDoc(doc(db, 'profiles', uid));
          profile = profileSnap.exists() ? (profileSnap.data() as UserProfile) : null;
          profileMemCache.set(uid, profile);
        } catch {
          profile = null;
        }
      }

      const msName = String(ms.displayName || '').trim() || (ms.firstName ? `${ms.firstName} ${ms.lastName || ''}`.trim() : '');
      const profileName = profile ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim() : '';
      const name = msName || profileName || (uid.includes('@') ? uid : 'משתמש ללא פרופיל');

      const rawPhone = includeSensitive ? String(ms.phone || profile?.primaryPhone || '').trim() : '';
      const phone = rawPhone ? (normalizePhone(rawPhone) || rawPhone) : '';
      const medicalNotes = includeSensitive ? (ms.notes || ms.medicalNotes || profile?.medicalNotes || '') : '';

      return {
        id: uid,
        clubId: ms.clubId,
        name,
        firstName: ms.firstName || profile?.firstName || '',
        lastName: ms.lastName || profile?.lastName || '',
        gender: ms.gender || profile?.gender || Gender.MALE,
        role: ms.role || Role.MEMBER,
        rank: ms.rank || 3,
        isSkipper: typeof ms.isSkipper === 'boolean' ? ms.isSkipper : Boolean(profile?.isSkipper),
        attendanceCount: typeof ms.attendanceCount === 'number' ? ms.attendanceCount : 0,
        lastAttendedAt: ms.lastAttendedAt || undefined,
        activityHistory: Array.isArray(ms.activityHistory) ? ms.activityHistory : [],
        dismissedRoleStreak: ms.dismissedRoleStreak || undefined,
        roleUpdatedAt: ms.roleUpdatedAt || undefined,
        needsManagerReview: typeof ms.needsManagerReview === 'boolean' ? ms.needsManagerReview : undefined,
        managerReviewedAt: ms.managerReviewedAt || undefined,
        phone,
        notes: medicalNotes,
        tags: Array.isArray(ms.tags) ? ms.tags : [],
        photoURL: profile?.photoURL || ms.photoURL || undefined,
        preferredBoatType: ms.preferredBoatType || undefined,
        genderConstraint: ms.genderConstraint || undefined,
        mustPairWith: ms.mustPairWith || [],
        preferPairWith: ms.preferPairWith || [],
        cannotPairWith: ms.cannotPairWith || [],
      } as Person;
    })
  );
};
