export const MAX_RESET_BACKUPS = 2;

export interface BackupDocEntry {
  id: string;
  data: Record<string, unknown>;
}

export interface SystemResetBackupCollections {
  profiles: BackupDocEntry[];
  memberships: BackupDocEntry[];
  whatsapp_members: BackupDocEntry[];
  polls_events: BackupDocEntry[];
  poll_votes: BackupDocEntry[];
  clubs: BackupDocEntry[];
  club_sessions: BackupDocEntry[];
  invites: BackupDocEntry[];
  shared_pairings: BackupDocEntry[];
  notifications: BackupDocEntry[];
}

export interface SystemResetBackupCounts {
  profiles: number;
  memberships: number;
  whatsappMembers: number;
  polls: number;
  votes: number;
  clubs: number;
  sessions: number;
}

export interface SystemResetBackupMeta {
  id: string;
  createdAt: string;
  createdAtMs: number;
  createdByEmail: string;
  appVersion: string;
  counts: SystemResetBackupCounts;
  storage: 'CLOUD_AND_LOCAL' | 'CLOUD' | 'LOCAL';
  prunedOldBackups?: number;
}

export interface SystemResetBackupRecord extends SystemResetBackupMeta {
  collections: SystemResetBackupCollections;
}

const DB_NAME = 'teamplaner_system_backups_v1';
const STORE_NAME = 'reset_backups';

const openBackupDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });

const readAllRecords = async (): Promise<SystemResetBackupRecord[]> => {
  const db = await openBackupDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as SystemResetBackupRecord[]) || []);
    req.onerror = () => reject(req.error || new Error('IndexedDB read failed'));
    tx.oncomplete = () => db.close();
  });
};

export const saveLocalResetBackup = async (record: SystemResetBackupRecord): Promise<number> => {
  const db = await openBackupDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error('IndexedDB write failed')); };
  });

  const all = await readAllRecords();
  const sorted = [...all].sort((a, b) => b.createdAtMs - a.createdAtMs);
  const toDelete = sorted.slice(MAX_RESET_BACKUPS);
  if (toDelete.length === 0) return 0;

  const pruneDb = await openBackupDb();
  await new Promise<void>((resolve, reject) => {
    const tx = pruneDb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    toDelete.forEach((old) => store.delete(old.id));
    tx.oncomplete = () => { pruneDb.close(); resolve(); };
    tx.onerror = () => { pruneDb.close(); reject(tx.error || new Error('IndexedDB prune failed')); };
  });
  return toDelete.length;
};

export const listLocalResetBackups = async (): Promise<SystemResetBackupMeta[]> => {
  try {
    const all = await readAllRecords();
    return all
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, MAX_RESET_BACKUPS)
      .map(({ collections: _omit, ...meta }) => meta);
  } catch {
    return [];
  }
};

export const getLocalResetBackup = async (id: string): Promise<SystemResetBackupRecord | null> => {
  try {
    const db = await openBackupDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as SystemResetBackupRecord) || null);
      req.onerror = () => reject(req.error || new Error('IndexedDB get failed'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
};
