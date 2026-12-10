import { doc, writeBatch } from 'firebase/firestore';
import { db } from '../../firebase';
import { APP_VERSION } from '../../config/version';
import { addLog } from '../syncService';
import {
  listCloudResetBackups,
  loadCloudResetBackup,
  saveCloudResetBackup,
} from './resetBackupCloud';
import {
  BackupDocEntry,
  getLocalResetBackup,
  listLocalResetBackups,
  MAX_RESET_BACKUPS,
  saveLocalResetBackup,
  SystemResetBackupCollections,
  SystemResetBackupCounts,
  SystemResetBackupMeta,
  SystemResetBackupRecord,
} from './resetBackupStorage';

const toSerializable = (val: unknown): unknown => {
  if (val === null || val === undefined) return val;
  if (typeof val === 'object' && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (Array.isArray(val)) return val.map(toSerializable);
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    Object.entries(val as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) out[k] = toSerializable(v);
    });
    return out;
  }
  return val;
};

export const serializeSnapDocs = (
  snap: { docs: Array<{ id: string; data: () => Record<string, unknown> }> } | null | undefined
): BackupDocEntry[] =>
  (snap?.docs || []).map((d) => ({
    id: d.id,
    data: toSerializable(d.data()) as Record<string, unknown>,
  }));

export const createRollingResetBackup = async (
  collections: SystemResetBackupCollections,
  actorEmail = 'unknown'
): Promise<SystemResetBackupMeta> => {
  const nowMs = Date.now();
  const id = `reset_backup_${nowMs}`;
  const counts: SystemResetBackupCounts = {
    profiles: collections.profiles.length,
    memberships: collections.memberships.length,
    whatsappMembers: collections.whatsapp_members.length,
    polls: collections.polls_events.length,
    votes: collections.poll_votes.length,
    clubs: collections.clubs.length,
    sessions: collections.club_sessions.length,
  };
  const baseRecord: SystemResetBackupRecord = {
    id,
    createdAt: new Date(nowMs).toISOString(),
    createdAtMs: nowMs,
    createdByEmail: actorEmail,
    appVersion: APP_VERSION,
    counts,
    storage: 'CLOUD_AND_LOCAL',
    collections,
  };

  let cloudOk = false;
  let localOk = false;
  let pruned = 0;

  try {
    pruned = Math.max(pruned, await saveCloudResetBackup(baseRecord));
    cloudOk = true;
  } catch (err) {
    addLog(`Reset backup cloud save skipped (${err})`, 'WARN');
  }

  const storage: SystemResetBackupMeta['storage'] = cloudOk ? 'CLOUD_AND_LOCAL' : 'LOCAL';
  try {
    pruned = Math.max(pruned, await saveLocalResetBackup({ ...baseRecord, storage }));
    localOk = true;
  } catch (err) {
    addLog(`Reset backup local save failed (${err})`, 'WARN');
  }

  if (!cloudOk && !localOk) {
    throw new Error('לא ניתן היה ליצור גיבוי לפני האיפוס — האיפוס בוטל למען הבטיחות.');
  }

  const finalStorage: SystemResetBackupMeta['storage'] =
    cloudOk && localOk ? 'CLOUD_AND_LOCAL' : cloudOk ? 'CLOUD' : 'LOCAL';

  addLog(`Reset rolling backup saved (${id}, storage=${finalStorage}, pruned=${pruned})`, 'SYNC');
  const { collections: _omit, ...meta } = baseRecord;
  return { ...meta, storage: finalStorage, prunedOldBackups: pruned };
};

export const listResetBackups = async (): Promise<SystemResetBackupMeta[]> => {
  const byId = new Map<string, SystemResetBackupMeta>();
  const local = await listLocalResetBackups();
  local.forEach((m) => byId.set(m.id, { ...m, storage: 'LOCAL' }));

  try {
    const cloud = await listCloudResetBackups();
    cloud.forEach((m) => {
      const existing = byId.get(m.id);
      byId.set(m.id, { ...m, storage: existing ? 'CLOUD_AND_LOCAL' : 'CLOUD' });
    });
  } catch {
    // Cloud rules may not be deployed yet; local backups remain available
  }

  return Array.from(byId.values())
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, MAX_RESET_BACKUPS);
};

export const loadResetBackupRecord = async (id: string): Promise<SystemResetBackupRecord | null> => {
  const local = await getLocalResetBackup(id);
  if (local) return local;
  return loadCloudResetBackup(id);
};

export const restoreFromResetBackup = async (
  id: string
): Promise<{ restoredDocs: number; skippedBotDocs: number }> => {
  const record = await loadResetBackupRecord(id);
  if (!record) throw new Error('הגיבוי המבוקש לא נמצא.');

  const writableCols: Array<keyof SystemResetBackupCollections> = [
    'clubs', 'profiles', 'memberships', 'whatsapp_members', 'club_sessions', 'invites', 'shared_pairings', 'notifications',
  ];
  let restoredDocs = 0;

  for (const colName of writableCols) {
    const entries = record.collections[colName] || [];
    for (let i = 0; i < entries.length; i += 350) {
      const batch = writeBatch(db);
      entries.slice(i, i + 350).forEach((entry) => {
        batch.set(doc(db, colName, entry.id), entry.data, { merge: true });
      });
      await batch.commit();
      restoredDocs += Math.min(350, entries.length - i);
    }
  }

  const skippedBotDocs =
    (record.collections.polls_events?.length || 0) + (record.collections.poll_votes?.length || 0);
  addLog(`Restored backup ${id}: docs=${restoredDocs}, skippedBotDocs=${skippedBotDocs}`, 'SYNC');
  return { restoredDocs, skippedBotDocs };
};

export const downloadResetBackupJson = async (id: string): Promise<boolean> => {
  const record = await loadResetBackupRecord(id);
  if (!record) return false;
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `etgarim-${record.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
};
