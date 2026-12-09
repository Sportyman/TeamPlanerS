import { StateCreator } from 'zustand';
import { AppState } from '../store';
import { ClubID } from '../../types';
import { VoteChangeAlert } from '../../types/whatsapp';

export interface NotificationAction {
  to: string;
  label?: string;
}

export interface Notification {
  id: string;
  message: string;
  timestamp: string;
  type: 'INFO' | 'SUCCESS' | 'WARN';
  action?: NotificationAction;
  read?: boolean;
}

export interface AddNotificationOptions {
  dedupeKey?: string;
}

export interface NotificationSlice {
  notifications: Notification[];
  unreadCount: number;
  seenNotificationKeys: string[];
  voteAlertsByClub: Record<ClubID, VoteChangeAlert[]>;
  addNotification: (
    message: string,
    type?: 'INFO' | 'SUCCESS' | 'WARN',
    action?: NotificationAction,
    options?: AddNotificationOptions
  ) => void;
  clearUnread: () => void;
  addVoteAlerts: (clubId: ClubID, alerts: VoteChangeAlert[]) => void;
  dismissVoteAlert: (clubId: ClubID, alertId: string) => void;
  clearVoteAlerts: (clubId: ClubID) => void;
}

export const createNotificationSlice: StateCreator<AppState, [], [], NotificationSlice> = (set) => ({
  notifications: [
    { id: '1', message: 'ברוכים הבאים למערכת אתגרים!', timestamp: new Date().toISOString(), type: 'INFO', read: true },
  ],
  unreadCount: 0,
  seenNotificationKeys: [],
  voteAlertsByClub: {},

  addNotification: (message, type = 'INFO', action, options) => set((state) => {
    const key = options?.dedupeKey;
    if (key && state.seenNotificationKeys.includes(key)) {
      return state;
    }
    const nextItem: Notification = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      message,
      timestamp: new Date().toISOString(),
      type,
      read: false,
      ...(action ? { action } : {}),
    };
    return {
      notifications: [nextItem, ...state.notifications].slice(0, 25),
      unreadCount: state.unreadCount + 1,
      seenNotificationKeys: key
        ? [...state.seenNotificationKeys, key].slice(-120)
        : state.seenNotificationKeys,
    };
  }),

  clearUnread: () => set((state) => ({
    unreadCount: 0,
    notifications: state.notifications.map((n) => (n.read ? n : { ...n, read: true })),
  })),

  addVoteAlerts: (clubId, alerts) => set((state) => {
    if (!clubId || alerts.length === 0) return state;
    const prev = state.voteAlertsByClub[clubId] || [];
    const seen = new Set(prev.map((a) => a.id));
    const fresh = alerts.filter((a) => !seen.has(a.id));
    if (fresh.length === 0) return state;
    return {
      voteAlertsByClub: {
        ...state.voteAlertsByClub,
        [clubId]: [...fresh, ...prev].slice(0, 100),
      },
    };
  }),

  dismissVoteAlert: (clubId, alertId) => set((state) => {
    if (!clubId) return state;
    const prev = state.voteAlertsByClub[clubId] || [];
    const next = prev.filter((a) => a.id !== alertId);
    if (next.length === prev.length) return state;
    return { voteAlertsByClub: { ...state.voteAlertsByClub, [clubId]: next } };
  }),

  clearVoteAlerts: (clubId) => set((state) => {
    if (!clubId || !(state.voteAlertsByClub[clubId]?.length)) return state;
    return { voteAlertsByClub: { ...state.voteAlertsByClub, [clubId]: [] } };
  }),
});
