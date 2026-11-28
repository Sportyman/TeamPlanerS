import { StateCreator } from 'zustand';
import { AppState } from '../store';
import { auth, googleProvider } from '../../firebase';
import { signInWithPopup, signOut } from 'firebase/auth';
import { getUserProfile, getUserMemberships } from '../../services/profileService';
import { fetchGlobalConfig } from '../../services/syncService';
import { fetchUserAccessGrants } from '../../services/auth/accessGrantService';
import { clearProfileMemCache } from '../../services/membershipHydration';
import { isGrantActive } from '../../services/auth/rbacService';
import { canUserAccessClub } from '../../services/auth/clubVisibilityService';
import { formatGoogleAuthError } from '../../services/auth/authErrorMessage';
import { UserProfile, ClubMembership, UserPermission, ClubID, AccessLevel } from '../../types';
import { AccessGrant, ManagementTier } from '../../types/rbac';

export const APP_OWNER_EMAIL = 'shay4383@gmail.com';

const clearLocalCachesOnLogout = () => {
  clearProfileMemCache();
  try {
    localStorage.removeItem('etgarim-storage');
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('teamplaner_wa_poll_sync_')) {
        localStorage.removeItem(key);
      }
    });
  } catch {
    // Ignore storage access errors in restricted contexts
  }
};

export interface AuthSlice {
  user: { uid: string; email: string; isAdmin: boolean; isOwner?: boolean; photoURL?: string } | null;
  userProfile: UserProfile | null;
  memberships: ClubMembership[];
  accessGrants: AccessGrant[];
  superAdmins: string[];
  protectedAdmins: string[];
  permissions: UserPermission[];
  authInitialized: boolean;
  isLoadingResources: boolean;
  authError: string | null;

  loginWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  setUserProfile: (profile: UserProfile) => void;
  setAccessGrants: (grants: AccessGrant[]) => void;
  loadUserResources: (uid: string) => Promise<void>;
  setAuthInitialized: (initialized: boolean) => void;
  setAuthError: (error: string | null) => void;
  refreshMemberships: () => Promise<void>;
  addSuperAdmin: (email: string) => void;
  removeSuperAdmin: (email: string) => void;
  addPermission: (email: string, clubId: ClubID, level: AccessLevel) => void;
  removePermission: (email: string, clubId: ClubID) => void;
}

export const createAuthSlice: StateCreator<AppState, [], [], AuthSlice> = (set, get) => ({
  user: null,
  userProfile: null,
  memberships: [],
  accessGrants: [],
  superAdmins: [],
  protectedAdmins: [],
  permissions: [],
  authInitialized: false,
  isLoadingResources: false,
  authError: null,

  loginWithGoogle: async () => {
    set({ authError: null, isLoadingResources: true });
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!result.user.emailVerified || !result.user.email) {
        await signOut(auth).catch(() => {});
        set({ user: null, authError: 'יש להתחבר באמצעות חשבון Google עם כתובת אימייל מאומתת.', isLoadingResources: false });
        return false;
      }
      const email = result.user.email.toLowerCase().trim();
      const uid = result.user.uid;
      await fetchGlobalConfig(true);
      const { superAdmins, protectedAdmins } = get();
      const isOwner = email === APP_OWNER_EMAIL || protectedAdmins.some((a) => a.toLowerCase() === email);
      const isSuperAdmin = isOwner || superAdmins.some((a) => a.toLowerCase() === email);

      set({
        user: { uid, email, isAdmin: isSuperAdmin, isOwner, photoURL: result.user.photoURL || undefined },
        isLoadingResources: true,
      });
      await get().loadUserResources(uid);
      return true;
    } catch (error) {
      console.error('Login error:', error);
      set({ authError: formatGoogleAuthError(error), isLoadingResources: false });
      return false;
    }
  },

  logout: async () => {
    try { await signOut(auth); } catch {}
    clearLocalCachesOnLogout();
    set({
      user: null,
      userProfile: null,
      memberships: [],
      accessGrants: [],
      people: [],
      invites: [],
      superAdmins: [],
      protectedAdmins: [],
      permissions: [],
      snapshots: {},
      notifications: [],
      unreadCount: 0,
      activeClub: null,
      isLoadingResources: false,
    });
  },

  setUserProfile: (profile) => set({ userProfile: profile }),
  setAccessGrants: (accessGrants) => set({ accessGrants }),

  loadUserResources: async (uid) => {
    if (!uid) return;
    set({ isLoadingResources: true });
    try {
      await fetchGlobalConfig(true);
      const currentEmail = get().user?.email?.toLowerCase().trim() || auth.currentUser?.email?.toLowerCase().trim() || '';
      const [profile, memberships, accessGrants] = await Promise.all([
        getUserProfile(uid),
        getUserMemberships(uid),
        fetchUserAccessGrants(uid, currentEmail),
      ]);
      const { user, superAdmins, protectedAdmins, clubs, activeClub } = get();
      const email = user?.email?.toLowerCase() || currentEmail;
      const isOwner = email === APP_OWNER_EMAIL || protectedAdmins.some((a) => a.toLowerCase() === email);
      const hasGlobalGrant = accessGrants.some(
        (g) => isGrantActive(g) && g.scope.type === 'GLOBAL' && g.tier >= ManagementTier.GLOBAL_ADMIN
      );
      const isSuperAdmin = isOwner || hasGlobalGrant || superAdmins.some((a) => a.toLowerCase() === email);

      const activeStillPermitted = canUserAccessClub({
        clubId: activeClub,
        userEmail: email,
        isSuperAdmin,
        isOwner,
        memberships,
        accessGrants,
        clubs,
      });

      set({
        userProfile: profile,
        memberships,
        accessGrants,
        user: user ? { ...user, isAdmin: isSuperAdmin, isOwner } : user,
        activeClub: activeStillPermitted ? activeClub : null,
        isLoadingResources: false,
      });
    } catch (e) {
      console.error('Resource loading failed', e);
      set({ isLoadingResources: false });
    }
  },

  setAuthInitialized: (val) => set({ authInitialized: val }),
  setAuthError: (err) => set({ authError: err }),

  refreshMemberships: async () => {
    const { user } = get();
    if (user) {
      const [ms, grants] = await Promise.all([
        getUserMemberships(user.uid),
        fetchUserAccessGrants(user.uid, user.email),
      ]);
      set({ memberships: ms, accessGrants: grants });
    }
  },

  addSuperAdmin: (email) => set((state) => {
    const normalized = email.toLowerCase().trim();
    if (state.superAdmins.includes(normalized)) return state;
    return { superAdmins: [...state.superAdmins, normalized] };
  }),

  removeSuperAdmin: (email) => set((state) => {
    const normalized = email.toLowerCase().trim();
    if (normalized === APP_OWNER_EMAIL || state.protectedAdmins.includes(normalized)) return state;
    return { superAdmins: state.superAdmins.filter((a) => a.toLowerCase() !== normalized) };
  }),

  addPermission: (email, clubId, level) => set((state) => {
    const normalizedEmail = email.toLowerCase().trim();
    const filtered = state.permissions.filter((p) => !(p.email.toLowerCase() === normalizedEmail && p.clubId === clubId));
    return { permissions: [...filtered, { email: normalizedEmail, clubId, accessLevel: level }] };
  }),

  removePermission: (email, clubId) => set((state) => {
    const normalizedEmail = email.toLowerCase().trim();
    return { permissions: state.permissions.filter((p) => !(p.email.toLowerCase() === normalizedEmail && p.clubId === clubId)) };
  }),
});
