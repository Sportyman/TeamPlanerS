import { doc, increment, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAppStore } from '../store';
import { ClubID, Gender, MembershipStatus, Person, Role } from '../types';
import { buildNextActivityHistory } from './activityHistoryService';
import { addLog } from './logging/systemLogger';

export const recordClubAttendance = async (
  clubId: ClubID,
  attendedPeople: Person[],
  pollMeta?: { pollId?: string; question?: string }
) => {
  const today = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const store = useAppStore.getState();
  const updatedMap = new Map<string, Person>();
  await Promise.all(
    attendedPeople.map(async (p) => {
      const savedBase = store.people.find((existing) => existing.clubId === clubId && existing.id === p.id);
      const keepBaseRole = Boolean(savedBase && !savedBase.isWhatsAppGroupOnly && savedBase.role !== Role.UNASSIGNED);
      const persistedRole = keepBaseRole ? savedBase!.role : p.role;
      const { nextHistory, isNewDay, changedRoleOnSameDay } = buildNextActivityHistory(p, today, nowIso, pollMeta);
      if (!isNewDay && !changedRoleOnSameDay) return;
      try {
        const payload: Record<string, any> = {
          uid: p.id, clubId, displayName: p.name, gender: p.gender || Gender.MALE,
          role: persistedRole, rank: p.rank ?? 3, isSkipper: Boolean(p.isSkipper),
          phone: p.phone || '', status: MembershipStatus.ACTIVE,
          activityHistory: nextHistory, lastUpdate: nowIso,
        };
        if (isNewDay) {
          payload.attendanceCount = increment(1);
          payload.lastAttendedAt = nowIso;
        }
        if (p.photoURL) payload.photoURL = p.photoURL;
        await setDoc(doc(db, 'memberships', `${clubId}_${p.id}`), payload, { merge: true });
        updatedMap.set(p.id, {
          ...p,
          role: persistedRole,
          isWhatsAppGroupOnly: false,
          attendanceCount: isNewDay ? (p.attendanceCount || 0) + 1 : p.attendanceCount,
          lastAttendedAt: isNewDay ? nowIso : p.lastAttendedAt,
          activityHistory: nextHistory,
        });
      } catch (err) {
        addLog(`Attendance count update skipped for ${p.name}: ${err}`, 'WARN');
      }
    })
  );
  if (updatedMap.size > 0) {
    const currentClubIds = new Set(store.people.map((p) => `${p.clubId}:${p.id}`));
    const nextPeople = store.people.map((p) => (p.clubId === clubId && updatedMap.has(p.id) ? updatedMap.get(p.id)! : p));
    updatedMap.forEach((p) => {
      if (!currentClubIds.has(`${clubId}:${p.id}`)) nextPeople.push(p);
    });
    store.setPeople(nextPeople);
    addLog(`Recorded club attendance for ${clubId}`, 'STATE', { updatedCount: updatedMap.size, totalAttended: attendedPeople.length });
  }
};
