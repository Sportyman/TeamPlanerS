import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { NotificationAction } from '../store/slices/createNotificationSlice';

export interface IncomingClubNotification {
  id: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARN';
  action?: NotificationAction;
}

export const subscribeToClubNotifications = (
  clubId: string,
  mountedAtMs: number,
  onNotification: (item: IncomingClubNotification) => void
): (() => void) => {
  let initialBatch = true;
  const q = query(
    collection(db, 'notifications'),
    where('clubId', '==', clubId),
    orderBy('timestamp', 'desc'),
    limit(15)
  );

  return onSnapshot(q, (snap) => {
    if (initialBatch) {
      initialBatch = false;
      return;
    }
    snap.docChanges().forEach((change) => {
      if (change.type !== 'added') return;
      const data = change.doc.data();
      const tsMs = data.timestamp ? Date.parse(String(data.timestamp)) : 0;
      if (tsMs && tsMs < mountedAtMs - 5000) return;
      onNotification({
        id: change.doc.id,
        message: String(data.message || ''),
        type: (data.type as 'INFO' | 'SUCCESS' | 'WARN') || 'INFO',
        action: data.action as NotificationAction | undefined,
      });
    });
  });
};
