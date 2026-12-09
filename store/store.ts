
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createAuthSlice, AuthSlice } from './slices/createAuthSlice';
import { createGlobalSlice, GlobalSlice } from './slices/createGlobalSlice';
import { createSessionSlice, SessionSlice } from './slices/createSessionSlice';
import { createPairingSlice, PairingSlice } from './slices/createPairingSlice';
import { createInviteSlice, InviteSlice } from './slices/createInviteSlice';
import { createNotificationSlice, NotificationSlice } from './slices/createNotificationSlice';
import { BoatDefinition, BoatInventory } from '../types';

export type AppState = AuthSlice & GlobalSlice & SessionSlice & PairingSlice & InviteSlice & NotificationSlice;

export const EMPTY_SESSION = { inventory: {}, presentPersonIds: [], teams: [] };

export const createInventoryFromDefs = (defs: BoatDefinition[]): BoatInventory => {
    const inv: BoatInventory = {};
    defs.forEach(d => inv[d.id] = d.defaultCount);
    return inv;
};

export const useAppStore = create<AppState>()(
  persist(
    (...args) => ({
      ...createAuthSlice(...args),
      ...createGlobalSlice(...args),
      ...createSessionSlice(...args),
      ...createPairingSlice(...args),
      ...createInviteSlice(...args),
      ...createNotificationSlice(...args),
    }),
    {
      name: 'etgarim-storage',
      version: 56.0,
      migrate: (persistedState: unknown, version: number) => {
        const state = (persistedState as Partial<AppState> & { pairingDirty?: boolean } | null) || {};
        if (version < 52 && state.sessions) {
          const cleanedSessions: typeof state.sessions = {};
          Object.entries(state.sessions).forEach(([clubId, sess]) => {
            cleanedSessions[clubId] = {
              inventory: sess?.inventory || {},
              presentPersonIds: [],
              teams: [],
            };
          });
          return { activeClub: state.activeClub || null, clubSettings: state.clubSettings, clubs: state.clubs, locations: state.locations, sessions: cleanedSessions, pairingDirtyByClub: {} };
        }
        if (version < 56) {
          const { pairingDirty: _dropped, ...rest } = state;
          return { ...rest, pairingDirtyByClub: {} };
        }
        return state;
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setHasHydrated(true);
        }
      },
      partialize: (state) => {
        const savedSessions: typeof state.sessions = {};
        Object.entries(state.sessions || {}).forEach(([clubId, sess]) => {
          savedSessions[clubId] = {
            inventory: sess?.inventory || {},
            presentPersonIds: Array.isArray(sess?.presentPersonIds) ? sess.presentPersonIds : [],
            teams: Array.isArray(sess?.teams) ? sess.teams : [],
          };
        });
        return {
          activeClub: state.activeClub,
          sessions: savedSessions,
          clubSettings: state.clubSettings,
          clubs: state.clubs,
          locations: state.locations,
          pairingDirtyByClub: state.pairingDirtyByClub,
          seenNotificationKeys: state.seenNotificationKeys,
          voteAlertsByClub: state.voteAlertsByClub,
        };
      },
    }
  )
);
