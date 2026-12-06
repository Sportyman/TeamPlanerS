
import { StateCreator } from 'zustand';
import { AppState } from '../store';
import { ClubID, SessionState, BoatInventory, BoatDefinition, Person, PersonSnapshot } from '../../types';
import { KAYAK_DEFINITIONS, SAILING_DEFINITIONS } from '../../mockData';
import {
  INITIAL_EMPTY_SESSION,
  createInitialInventory,
  syncSessionTeamsRoster,
} from './sessionSliceHelpers';

export interface AttendanceHistoryEntry {
  ids: string[];
  label: string;
}

export interface SessionSlice {
  sessions: Record<ClubID, SessionState>;
  snapshots: Record<ClubID, PersonSnapshot[]>;
  attendanceHistories: Record<ClubID, AttendanceHistoryEntry[]>;
  attendanceRedoHistories: Record<ClubID, AttendanceHistoryEntry[]>;

  toggleAttendance: (id: string) => void;
  setBulkAttendance: (ids: string[], label?: string, recordHistory?: boolean) => void;
  syncLiveSessionRoster: (effectivePeople: Person[], presentIds: string[]) => void;
  undoAttendance: () => string | null;
  redoAttendance: () => string | null;
  updateInventory: (inventory: BoatInventory) => void;
  addBoatDefinition: (def: BoatDefinition) => void;
  updateBoatDefinition: (def: BoatDefinition) => void;
  removeBoatDefinition: (boatId: string) => void;
  saveSnapshot: (name: string) => void;
  loadSnapshot: (snapshotId: string) => void;
  deleteSnapshot: (snapshotId: string) => void;
}

export const createSessionSlice: StateCreator<AppState, [], [], SessionSlice> = (set, get) => ({
  sessions: {
    'KAYAK': { ...INITIAL_EMPTY_SESSION, inventory: createInitialInventory(KAYAK_DEFINITIONS) },
    'SAILING': { ...INITIAL_EMPTY_SESSION, inventory: createInitialInventory(SAILING_DEFINITIONS) }
  },
  snapshots: {},
  attendanceHistories: {},
  attendanceRedoHistories: {},

  toggleAttendance: (id) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const currentSession = state.sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    const isPresent = currentSession.presentPersonIds.includes(id);
    const newPresent = isPresent ? currentSession.presentPersonIds.filter(pid => pid !== id) : [...currentSession.presentPersonIds, id];
    const personName = state.people?.find((p) => p.id === id)?.name;
    const label = `${isPresent ? 'הסרת' : 'סימון'} ${personName || 'משתתף'}`;
    const prevHist = state.attendanceHistories?.[activeClub] || [];
    return {
      sessions: { ...state.sessions, [activeClub]: { ...currentSession, presentPersonIds: newPresent } },
      attendanceHistories: { ...(state.attendanceHistories || {}), [activeClub]: [...prevHist, { ids: currentSession.presentPersonIds, label }].slice(-25) },
      attendanceRedoHistories: { ...(state.attendanceRedoHistories || {}), [activeClub]: [] },
    };
  }),

  setBulkAttendance: (ids, label = 'עדכון רשימת נוכחות', recordHistory = true) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const currentSession = state.sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    const prevIds = currentSession.presentPersonIds;
    const unchanged = prevIds.length === ids.length && prevIds.every((x) => ids.includes(x));
    if (unchanged) return state;
    const prevHist = state.attendanceHistories?.[activeClub] || [];
    return {
      sessions: { ...state.sessions, [activeClub]: { ...currentSession, presentPersonIds: ids } },
      ...(recordHistory ? {
        attendanceHistories: { ...(state.attendanceHistories || {}), [activeClub]: [...prevHist, { ids: prevIds, label }].slice(-25) },
        attendanceRedoHistories: { ...(state.attendanceRedoHistories || {}), [activeClub]: [] },
      } : {}),
      ...(currentSession.teams.length > 0 ? { pairingDirty: true } : {}),
    };
  }),

  syncLiveSessionRoster: (effectivePeople, presentIds) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const cur = state.sessions[activeClub];
    if (!cur || cur.teams.length === 0) return state;
    const { changed, nextTeams } = syncSessionTeamsRoster(cur, effectivePeople, presentIds);
    if (!changed) return state;
    return {
      sessions: { ...state.sessions, [activeClub]: { ...cur, teams: nextTeams } },
      pairingDirty: true,
    };
  }),

  undoAttendance: () => {
    const { activeClub, attendanceHistories, attendanceRedoHistories, sessions } = get();
    if (!activeClub) return null;
    const hist = attendanceHistories[activeClub] || [];
    if (hist.length === 0) return null;
    const last = hist[hist.length - 1];
    const currentSession = sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    const prevRedo = attendanceRedoHistories?.[activeClub] || [];
    set({
      sessions: { ...sessions, [activeClub]: { ...currentSession, presentPersonIds: last.ids } },
      attendanceHistories: { ...attendanceHistories, [activeClub]: hist.slice(0, -1) },
      attendanceRedoHistories: { ...(attendanceRedoHistories || {}), [activeClub]: [...prevRedo, { ids: currentSession.presentPersonIds, label: last.label }].slice(-25) },
    });
    return last.label;
  },

  redoAttendance: () => {
    const { activeClub, attendanceHistories, attendanceRedoHistories, sessions } = get();
    if (!activeClub) return null;
    const redoHist = attendanceRedoHistories?.[activeClub] || [];
    if (redoHist.length === 0) return null;
    const next = redoHist[redoHist.length - 1];
    const currentSession = sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    const prevHist = attendanceHistories[activeClub] || [];
    set({
      sessions: { ...sessions, [activeClub]: { ...currentSession, presentPersonIds: next.ids } },
      attendanceHistories: { ...attendanceHistories, [activeClub]: [...prevHist, { ids: currentSession.presentPersonIds, label: next.label }].slice(-25) },
      attendanceRedoHistories: { ...attendanceRedoHistories, [activeClub]: redoHist.slice(0, -1) },
    });
    return next.label;
  },

  updateInventory: (inventory) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const currentSession = state.sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    return { sessions: { ...state.sessions, [activeClub]: { ...currentSession, inventory } } };
  }),

  addBoatDefinition: (def) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const currentSettings = state.clubSettings[activeClub];
    const newDefs = [...currentSettings.boatDefinitions, def];
    const currentSession = state.sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    const newInventory = { ...currentSession.inventory, [def.id]: def.defaultCount };
    return {
        clubSettings: { ...state.clubSettings, [activeClub]: { ...currentSettings, boatDefinitions: newDefs } },
        sessions: { ...state.sessions, [activeClub]: { ...currentSession, inventory: newInventory } },
        pairingDirty: true
    };
  }),

  updateBoatDefinition: (def) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const currentSettings = state.clubSettings[activeClub];
    const newDefs = currentSettings.boatDefinitions.map(d => d.id === def.id ? def : d);
    return {
        clubSettings: { ...state.clubSettings, [activeClub]: { ...currentSettings, boatDefinitions: newDefs } },
        pairingDirty: true
    };
  }),

  removeBoatDefinition: (boatId) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const currentSettings = state.clubSettings[activeClub];
    const newDefs = currentSettings.boatDefinitions.filter(d => d.id !== boatId);
    const currentSession = state.sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    const newInventory = { ...currentSession.inventory };
    delete newInventory[boatId];
    return {
        clubSettings: { ...state.clubSettings, [activeClub]: { ...currentSettings, boatDefinitions: newDefs } },
        sessions: { ...state.sessions, [activeClub]: { ...currentSession, inventory: newInventory } },
        pairingDirty: true
    };
  }),

  saveSnapshot: (name) => set(state => {
    const clubId = state.activeClub;
    if (!clubId) return state;
    const currentPeople = state.people.filter(p => p.clubId === clubId);
    const newSnapshot = { id: Date.now().toString(), name, date: new Date().toISOString(), people: currentPeople };
    const currentSnapshots = state.snapshots[clubId] || [];
    return { snapshots: { ...state.snapshots, [clubId]: [newSnapshot, ...currentSnapshots] } };
  }),

  loadSnapshot: (snapshotId) => set(state => {
    const clubId = state.activeClub;
    if (!clubId) return state;
    const clubSnaps = state.snapshots[clubId] || [];
    const snap = clubSnaps.find(s => s.id === snapshotId);
    if (!snap) return state;
    const otherPeople = state.people.filter(p => p.clubId !== clubId);
    const restoredPeople = snap.people.map(p => ({ ...p, clubId }));
    return { people: [...otherPeople, ...restoredPeople], pairingDirty: true };
  }),

  deleteSnapshot: (snapshotId) => set(state => {
    const clubId = state.activeClub;
    if (!clubId) return state;
    const clubSnaps = state.snapshots[clubId] || [];
    return { snapshots: { ...state.snapshots, [clubId]: clubSnaps.filter(s => s.id !== snapshotId) } };
  }),
});
