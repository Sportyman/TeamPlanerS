import { db } from '../firebase';
import { collection, query, where, getDocs, doc, updateDoc, increment } from 'firebase/firestore';
import { AccessLevel, ClubInvite, MembershipStatus, Role, UserProfile } from '../types';
import { joinClub } from './profileService';
import { sendNotificationToClub } from './syncService';

export const isInviteValid = (invite: ClubInvite): boolean => {
  if (!invite || !invite.isActive) return false;
  if (invite.expiresAt) {
    const expMs = Date.parse(invite.expiresAt);
    if (Number.isFinite(expMs) && Date.now() > expMs) return false;
  }
  if (typeof invite.maxUses === 'number' && invite.maxUses > 0 && invite.usageCount >= invite.maxUses) {
    return false;
  }
  return true;
};

export const validateInviteToken = async (token: string): Promise<ClubInvite | null> => {
  try {
    const cleanToken = token.trim();
    if (!/^[a-zA-Z0-9_-]{8,128}$/.test(cleanToken)) return null;
    const q = query(collection(db, 'invites'), where('token', '==', cleanToken), where('isActive', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const invite = snap.docs[0].data() as ClubInvite;
    return isInviteValid(invite) ? invite : null;
  } catch (err) {
    console.error('Token validation error:', err);
    return null;
  }
};

export const incrementInviteUsage = async (inviteId: string): Promise<void> => {
  try {
    await updateDoc(doc(db, 'invites', inviteId), {
      usageCount: increment(1),
    });
  } catch (err) {
    console.error('Error incrementing invite usage:', err);
  }
};

export const completeInviteFlow = async (
  user: { uid: string; email: string },
  profile: UserProfile,
  invite: ClubInvite
): Promise<void> => {
  if (!isInviteValid(invite)) {
    throw new Error('קישור ההזמנה פג תוקף או מוצה.');
  }
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();

  const membership = {
    uid: user.uid,
    clubId: invite.clubId,
    role: invite.role || Role.MEMBER,
    accessLevel: AccessLevel.NONE,
    status: MembershipStatus.PENDING,
    displayName: fullName,
    firstName: profile.firstName,
    lastName: profile.lastName,
    gender: profile.gender,
    phone: profile.primaryPhone,
    photoURL: profile.photoURL || '',
    contactEmail: profile.contactEmail || user.email,
    medicalNotes: profile.medicalNotes || '',
    isSkipper: Boolean(profile.isSkipper),
    joinedClubDate: new Date().toISOString(),
    rank: 3,
  };
  await joinClub(membership);
  await sendNotificationToClub(invite.clubId, `בקשת הצטרפות חדשה מ: ${fullName}`, 'SUCCESS', user.uid);
  await incrementInviteUsage(invite.id);
};
