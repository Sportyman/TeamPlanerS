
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
      version: 51.0,
      migrate: (persistedState: unknown, version: number) => {
        const state = (persistedState as Partial<AppState> | null) || {};
        if (version < 51 && state.sessions) {
          const cleanedSessions: typeof state.sessions = {};
          Object.entries(state.sessions).forEach(([clubId, sess]) => {
            cleanedSessions[clubId] = {
              inventory: sess?.inventory || {},
              presentPersonIds: version < 48 ? [] : (sess?.presentPersonIds || []),
              teams: [],
            };
          });
          return { activeClub: state.activeClub || null, clubSettings: state.clubSettings, clubs: state.clubs, locations: state.locations, sessions: cleanedSessions };
        }
        return state;
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setHasHydrated(true);
        }
      },
      partialize: (state) => {
        const sanitizedSessions: typeof state.sessions = {};
        Object.entries(state.sessions || {}).forEach(([clubId, sess]) => {
          sanitizedSessions[clubId] = {
            inventory: sess?.inventory || {},
            presentPersonIds: sess?.presentPersonIds || [],
            teams: [],
          };
        });
        return {
          activeClub: state.activeClub,
          sessions: sanitizedSessions,
          clubSettings: state.clubSettings,
          clubs: state.clubs,
          locations: state.locations,
          pairingDirty: state.pairingDirty,
          seenNotificationKeys: state.seenNotificationKeys,
        };
      },
    }
  )
);
