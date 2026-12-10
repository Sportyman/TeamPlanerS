import { collection, deleteDoc, doc, getDoc, getDocs, getDocsFromServer, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import {
  MAX_RESET_BACKUPS,
  SystemResetBackupCollections,
  SystemResetBackupCounts,
  SystemResetBackupMeta,
  SystemResetBackupRecord,
} from './resetBackupStorage';

const CLOUD_COL = 'system_backups';
const CHUNK_CHAR_LIMIT = 450_000;

const deleteCloudBackup = async (backupId: string): Promise<void> => {
  const chunksSnap = await getDocs(collection(db, CLOUD_COL, backupId, 'chunks')).catch(() => null);
  for (const ch of chunksSnap?.docs || []) {
    await deleteDoc(ch.ref).catch(() => {});
  }
  await deleteDoc(doc(db, CLOUD_COL, backupId));
};

export const saveCloudResetBackup = async (record: SystemResetBackupRecord): Promise<number> => {
  const serialized = JSON.stringify(record.collections);
  const chunks: string[] = [];
  for (let i = 0; i < serialized.length; i += CHUNK_CHAR_LIMIT) {
    chunks.push(serialized.slice(i, i + CHUNK_CHAR_LIMIT));
  }

  await setDoc(doc(db, CLOUD_COL, record.id), {
    id: record.id,
    createdAt: record.createdAt,
    createdAtMs: record.createdAtMs,
    createdByEmail: record.createdByEmail,
    appVersion: record.appVersion,
    counts: record.counts,
    chunkCount: chunks.length,
    payloadJson: chunks.length === 1 ? chunks[0] : null,
  });

  if (chunks.length > 1) {
    for (let i = 0; i < chunks.length; i++) {
      await setDoc(doc(db, CLOUD_COL, record.id, 'chunks', `chunk_${i}`), { index: i, data: chunks[i] });
    }
  }

  const snap = await getDocsFromServer(collection(db, CLOUD_COL)).catch(() => getDocs(collection(db, CLOUD_COL)));
  const ordered = snap.docs
    .map((d) => ({ id: d.id, createdAtMs: Number(d.data().createdAtMs || 0) }))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
  const toPrune = ordered.slice(MAX_RESET_BACKUPS);
  for (const old of toPrune) {
    await deleteCloudBackup(old.id).catch(() => {});
  }
  return toPrune.length;
};

export const listCloudResetBackups = async (): Promise<SystemResetBackupMeta[]> => {
  const snap = await getDocsFromServer(collection(db, CLOUD_COL)).catch(() => getDocs(collection(db, CLOUD_COL)));
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      createdAt: String(data.createdAt || ''),
      createdAtMs: Number(data.createdAtMs || 0),
      createdByEmail: String(data.createdByEmail || ''),
      appVersion: String(data.appVersion || ''),
      counts: (data.counts || {}) as SystemResetBackupCounts,
      storage: 'CLOUD',
    };
  });
};

export const loadCloudResetBackup = async (id: string): Promise<SystemResetBackupRecord | null> => {
  try {
    const snap = await getDoc(doc(db, CLOUD_COL, id));
    if (!snap.exists()) return null;
    const data = snap.data();
    let jsonStr = typeof data.payloadJson === 'string' ? data.payloadJson : '';
    if (!jsonStr && Number(data.chunkCount || 0) > 1) {
      const chunksSnap = await getDocs(collection(db, CLOUD_COL, id, 'chunks'));
      jsonStr = chunksSnap.docs
        .map((c) => c.data() as { index: number; data: string })
        .sort((a, b) => a.index - b.index)
        .map((c) => c.data)
        .join('');
    }
    if (!jsonStr) return null;
    return {
      id,
      createdAt: String(data.createdAt || ''),
      createdAtMs: Number(data.createdAtMs || 0),
      createdByEmail: String(data.createdByEmail || ''),
      appVersion: String(data.appVersion || ''),
      counts: (data.counts || {}) as SystemResetBackupCounts,
      storage: 'CLOUD',
      collections: JSON.parse(jsonStr) as SystemResetBackupCollections,
    };
  } catch {
    return null;
  }
};
