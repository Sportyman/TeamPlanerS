
import { StateCreator } from 'zustand';
import { AppState } from '../store';
import { ClubID, SessionState, BoatInventory, BoatDefinition, Person, PersonSnapshot } from '../../types';
import { KAYAK_DEFINITIONS, SAILING_DEFINITIONS } from '../../mockData';
import { ClubSyncCapabilities, INITIAL_EMPTY_SESSION, computePairingDirtyAfterAttendance, createInitialInventory, syncSessionTeamsRoster } from './sessionSliceHelpers';

const dirtyPatchFor = (state: Pick<AppState, 'pairingDirtyByClub'>, clubId: ClubID, session: SessionState, nextIds: string[]) =>
  session.teams.length > 0
    ? { pairingDirtyByClub: { ...state.pairingDirtyByClub, [clubId]: computePairingDirtyAfterAttendance(session, nextIds) } }
    : {};

export interface AttendanceHistoryEntry { ids: string[]; label: string; }

export interface SessionSlice {
  sessions: Record<ClubID, SessionState>;
  snapshots: Record<ClubID, PersonSnapshot[]>;
  attendanceHistories: Record<ClubID, AttendanceHistoryEntry[]>;
  attendanceRedoHistories: Record<ClubID, AttendanceHistoryEntry[]>;

  toggleAttendance: (id: string) => void;
  setBulkAttendance: (ids: string[], label?: string, recordHistory?: boolean) => void;
  syncLiveSessionRoster: (effectivePeople: Person[], presentIds?: string[], capabilities?: ClubSyncCapabilities) => void;
  clearStalePollTeams: (clubId: ClubID) => void;
  applyCloudSession: (clubId: ClubID, session: SessionState) => void;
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
    const label = `${isPresent ? 'הסרת' : 'סימון'} ${state.people?.find((p) => p.id === id)?.name || 'משתתף'}`;
    const prevHist = state.attendanceHistories?.[activeClub] || [];
    return {
      sessions: { ...state.sessions, [activeClub]: { ...currentSession, presentPersonIds: newPresent } },
      attendanceHistories: { ...(state.attendanceHistories || {}), [activeClub]: [...prevHist, { ids: currentSession.presentPersonIds, label }].slice(-25) },
      attendanceRedoHistories: { ...(state.attendanceRedoHistories || {}), [activeClub]: [] },
      ...dirtyPatchFor(state, activeClub, currentSession, newPresent),
    };
  }),

  setBulkAttendance: (ids, label = 'עדכון רשימת נוכחות', recordHistory = true) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const currentSession = state.sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    const prevIds = currentSession.presentPersonIds;
    if (prevIds.length === ids.length && prevIds.every((x) => ids.includes(x))) return state;
    const prevHist = state.attendanceHistories?.[activeClub] || [];
    return {
      sessions: { ...state.sessions, [activeClub]: { ...currentSession, presentPersonIds: ids } },
      ...(recordHistory ? {
        attendanceHistories: { ...(state.attendanceHistories || {}), [activeClub]: [...prevHist, { ids: prevIds, label }].slice(-25) },
        attendanceRedoHistories: { ...(state.attendanceRedoHistories || {}), [activeClub]: [] },
      } : {}),
      ...dirtyPatchFor(state, activeClub, currentSession, ids),
    };
  }),

  syncLiveSessionRoster: (effectivePeople, presentIds, capabilities) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const cur = state.sessions[activeClub];
    if (!cur || cur.teams.length === 0) return state;
    const { teamsUpdated, requiresRepairing, nextTeams } = syncSessionTeamsRoster(cur, effectivePeople, presentIds, capabilities);
    const nextSession = teamsUpdated ? { ...cur, teams: nextTeams } : cur;
    const shouldClearStaleDirty = !requiresRepairing && Boolean(state.pairingDirtyByClub[activeClub]) && !computePairingDirtyAfterAttendance(nextSession, cur.presentPersonIds);
    if (!teamsUpdated && !requiresRepairing && !shouldClearStaleDirty) return state;
    return {
      ...(teamsUpdated ? { sessions: { ...state.sessions, [activeClub]: nextSession } } : {}),
      ...(requiresRepairing ? { pairingDirtyByClub: { ...state.pairingDirtyByClub, [activeClub]: true } } : shouldClearStaleDirty ? { pairingDirtyByClub: { ...state.pairingDirtyByClub, [activeClub]: false } } : {}),
    };
  }),

  clearStalePollTeams: (clubId) => set((state) => {
    const cur = state.sessions[clubId];
    if (!cur || cur.teams.length === 0 || cur.presentPersonIds.length > 0) return state;
    return { sessions: { ...state.sessions, [clubId]: { ...cur, teams: [] } }, pairingDirtyByClub: { ...state.pairingDirtyByClub, [clubId]: false } };
  }),

  applyCloudSession: (clubId, session) => set((state) => ({
    sessions: { ...state.sessions, [clubId]: session },
    pairingDirtyByClub: { ...state.pairingDirtyByClub, [clubId]: computePairingDirtyAfterAttendance(session, session.presentPersonIds) },
  })),

  undoAttendance: () => {
    const state = get();
    const { activeClub, attendanceHistories, attendanceRedoHistories, sessions } = state;
    const hist = activeClub ? (attendanceHistories[activeClub] || []) : [];
    if (!activeClub || !hist.length) return null;
    const last = hist[hist.length - 1];
    const cur = sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    set({
      sessions: { ...sessions, [activeClub]: { ...cur, presentPersonIds: last.ids } },
      attendanceHistories: { ...attendanceHistories, [activeClub]: hist.slice(0, -1) },
      attendanceRedoHistories: { ...(attendanceRedoHistories || {}), [activeClub]: [...(attendanceRedoHistories?.[activeClub] || []), { ids: cur.presentPersonIds, label: last.label }].slice(-25) },
      ...dirtyPatchFor(state, activeClub, cur, last.ids),
    });
    return last.label;
  },

  redoAttendance: () => {
    const state = get();
    const { activeClub, attendanceHistories, attendanceRedoHistories, sessions } = state;
    const redoHist = activeClub ? (attendanceRedoHistories?.[activeClub] || []) : [];
    if (!activeClub || !redoHist.length) return null;
    const next = redoHist[redoHist.length - 1];
    const cur = sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    set({
      sessions: { ...sessions, [activeClub]: { ...cur, presentPersonIds: next.ids } },
      attendanceHistories: { ...attendanceHistories, [activeClub]: [...(attendanceHistories[activeClub] || []), { ids: cur.presentPersonIds, label: next.label }].slice(-25) },
      attendanceRedoHistories: { ...attendanceRedoHistories, [activeClub]: redoHist.slice(0, -1) },
      ...dirtyPatchFor(state, activeClub, cur, next.ids),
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
    const curSettings = state.clubSettings[activeClub];
    const curSession = state.sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    return {
      clubSettings: { ...state.clubSettings, [activeClub]: { ...curSettings, boatDefinitions: [...curSettings.boatDefinitions, def] } },
      sessions: { ...state.sessions, [activeClub]: { ...curSession, inventory: { ...curSession.inventory, [def.id]: def.defaultCount } } },
      pairingDirtyByClub: { ...state.pairingDirtyByClub, [activeClub]: true },
    };
  }),

  updateBoatDefinition: (def) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const curSettings = state.clubSettings[activeClub];
    return {
      clubSettings: { ...state.clubSettings, [activeClub]: { ...curSettings, boatDefinitions: curSettings.boatDefinitions.map((d) => (d.id === def.id ? def : d)) } },
      pairingDirtyByClub: { ...state.pairingDirtyByClub, [activeClub]: true },
    };
  }),

  removeBoatDefinition: (boatId) => set((state) => {
    const { activeClub } = state;
    if (!activeClub) return state;
    const curSettings = state.clubSettings[activeClub];
    const curSession = state.sessions[activeClub] || { ...INITIAL_EMPTY_SESSION };
    const newInventory = { ...curSession.inventory };
    delete newInventory[boatId];
    return {
      clubSettings: { ...state.clubSettings, [activeClub]: { ...curSettings, boatDefinitions: curSettings.boatDefinitions.filter((d) => d.id !== boatId) } },
      sessions: { ...state.sessions, [activeClub]: { ...curSession, inventory: newInventory } },
      pairingDirtyByClub: { ...state.pairingDirtyByClub, [activeClub]: true },
    };
  }),

  saveSnapshot: (name) => set((state) => {
    const clubId = state.activeClub;
    if (!clubId) return state;
    const snap = { id: Date.now().toString(), name, date: new Date().toISOString(), people: state.people.filter((p) => p.clubId === clubId) };
    return { snapshots: { ...state.snapshots, [clubId]: [snap, ...(state.snapshots[clubId] || [])] } };
  }),
  loadSnapshot: (snapshotId) => set((state) => {
    const clubId = state.activeClub;
    const snap = clubId ? (state.snapshots[clubId] || []).find((s) => s.id === snapshotId) : undefined;
    if (!clubId || !snap) return state;
    return { people: [...state.people.filter((p) => p.clubId !== clubId), ...snap.people.map((p) => ({ ...p, clubId }))], pairingDirtyByClub: { ...state.pairingDirtyByClub, [clubId]: true } };
  }),
  deleteSnapshot: (snapshotId) => set((state) => {
    const clubId = state.activeClub;
    if (!clubId) return state;
    return { snapshots: { ...state.snapshots, [clubId]: (state.snapshots[clubId] || []).filter((s) => s.id !== snapshotId) } };
  }),
});
