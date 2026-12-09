
import { StateCreator } from 'zustand';
import { AppState } from '../store';
import { ClubInvite, ClubID, Role } from '../../types';
import { db } from '../../firebase';
import { collection, query, where, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';

export interface InviteSlice {
  invites: ClubInvite[];
  pendingInvite: ClubInvite | null;
  isLoadingInvites: boolean;

  fetchClubInvites: (clubId: ClubID) => Promise<void>;
  createClubInvite: (clubId: ClubID, role: Role, autoApprove: boolean) => Promise<string | null>;
  deleteClubInvite: (inviteId: string) => Promise<void>;
  setPendingInvite: (invite: ClubInvite | null) => void;
}

const generateSecureInviteToken = (): string => {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

export const createInviteSlice: StateCreator<AppState, [], [], InviteSlice> = (set, get) => ({
  invites: [],
  pendingInvite: null,
  isLoadingInvites: false,

  fetchClubInvites: async (clubId) => {
    set({ isLoadingInvites: true });
    try {
      const q = query(collection(db, 'invites'), where('clubId', '==', clubId));
      const snap = await getDocs(q);
      const invites: ClubInvite[] = [];
      for (const d of snap.docs) {
        const data = d.data() as ClubInvite;
        if (data.token && d.id !== data.token && /^[a-zA-Z0-9_-]{8,128}$/.test(data.token)) {
          const migrated: ClubInvite = { ...data, id: data.token };
          await setDoc(doc(db, 'invites', data.token), migrated, { merge: true }).catch(() => {});
          await deleteDoc(d.ref).catch(() => {});
          invites.push(migrated);
        } else {
          invites.push({ ...data, id: d.id });
        }
      }
      set({ invites, isLoadingInvites: false });
    } catch (err) {
      console.error("Error fetching invites:", err);
      set({ isLoadingInvites: false });
    }
  },

  createClubInvite: async (clubId, role, _autoApprove) => {
    const { user } = get();
    if (!user) return null;

    const token = generateSecureInviteToken();
    const now = Date.now();
    const newInvite: ClubInvite = {
      id: token,
      clubId,
      role,
      autoApprove: false,
      token,
      usageCount: 0,
      maxUses: 50,
      expiresAt: new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(now).toISOString(),
      createdBy: user.uid,
      isActive: true
    };

    try {
      await setDoc(doc(db, 'invites', newInvite.id), newInvite);
      set(state => ({ invites: [newInvite, ...state.invites] }));
      return token;
    } catch (err) {
      console.error("Error creating invite:", err);
      return null;
    }
  },

  deleteClubInvite: async (inviteId) => {
    try {
      await deleteDoc(doc(db, 'invites', inviteId));
      set(state => ({ invites: state.invites.filter(i => i.id !== inviteId) }));
    } catch (err) {
      console.error("Error deleting invite:", err);
    }
  },

  setPendingInvite: (invite) => set({ pendingInvite: invite }),
});
