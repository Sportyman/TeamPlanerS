import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { useAppStore } from '../../store';
import { AccessLevel, ManagementTier } from '../../types';
import { addLog } from '../syncService';
import { clearProfileMemCache } from '../membershipHydration';
import { clearSharedWhatsAppCaches } from '../whatsapp/sharedWaSubscriptions';
import { saveAccessGrant } from './accessGrantService';
import { createRollingResetBackup, serializeSnapDocs } from './resetBackupService';
import { SystemResetBackupMeta } from './resetBackupStorage';

export interface CleanResetResult {
  deletedMemberships: number;
  deletedWhatsAppDocs: number;
  deletedPolls: number;
  deletedVotes: number;
  deletedProfiles: number;
  deletedMiscDocs: number;
  migratedManagers: number;
  preservedAdmins: number;
  cleanedClubs: number;
  backup: SystemResetBackupMeta;
}

const fetchCol = (name: string) =>
  getDocsFromServer(collection(db, name)).catch(() => getDocs(collection(db, name)));

const deleteDocsInBatches = async (refs: Array<ReturnType<typeof doc>>): Promise<number> => {
  let deleted = 0;
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    const chunk = refs.slice(i, i + 400);
    chunk.forEach((ref) => batch.delete(ref));
    await batch.commit();
    deleted += chunk.length;
  }
  return deleted;
};

const clearLocalPollCaches = () => {
  try {
    const prefixes = [
      'teamplaner_poll_sync_v1_',
      'teamplaner_wa_poll_sync_',
      'etgarim_unmatched_dismissed_',
      'etgarim_manual_inv_',
    ];
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && prefixes.some((p) => key.startsWith(p))) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage quota / sandbox restrictions
  }
};

export const resetAllParticipantsExceptSuperAdmins = async (
  fallbackSuperAdmins: string[] = []
): Promise<CleanResetResult> => {
  const superEmails = new Set<string>(
    fallbackSuperAdmins.map((e) => e.toLowerCase().trim()).filter(Boolean)
  );
  if (auth.currentUser?.email) {
    superEmails.add(auth.currentUser.email.toLowerCase().trim());
  }

  try {
    const globalRef = doc(db, 'config', 'global');
    const globalSnap = await getDocFromServer(globalRef).catch(() => getDoc(globalRef));
    if (globalSnap.exists()) {
      const data = globalSnap.data();
      [...(data.superAdmins || []), ...(data.protectedAdmins || [])].forEach((email: unknown) => {
        if (typeof email === 'string' && email.trim()) {
          superEmails.add(email.toLowerCase().trim());
        }
      });
    }
  } catch (err) {
    addLog(`Clean reset: could not refresh config/global (${err})`, 'WARN');
  }

  const preservedAdminUids = new Set<string>();
  const preservedAdminEmails = new Set<string>(superEmails);
  if (auth.currentUser?.uid) preservedAdminUids.add(auth.currentUser.uid);

  const existingClubGrants = new Set<string>();
  try {
    const grantsSnap = await fetchCol('access_grants');
    grantsSnap.docs.forEach((d) => {
      const g = d.data();
      if (g.isActive === false) return;
      const uid = String(g.uid || '').trim();
      const email = String(g.email || '').toLowerCase().trim();
      if (uid) preservedAdminUids.add(uid);
      if (email) preservedAdminEmails.add(email);
      if (uid && g.scope?.type === 'CLUB' && g.scope?.clubId) {
        existingClubGrants.add(`${uid}:${g.scope.clubId}`);
      }
    });
  } catch (err) {
    addLog(`Clean reset: access_grants read warning (${err})`, 'WARN');
  }

  const [profilesSnap, membershipsSnap, whatsappSnap, pollsSnap, votesSnap, notifSnap, pairingsSnap, invitesSnap, clubsSnap, sessionsSnap] =
    await Promise.all([
      fetchCol('profiles'),
      fetchCol('memberships'),
      fetchCol('whatsapp_members'),
      fetchCol('polls_events'),
      fetchCol('poll_votes'),
      fetchCol('notifications').catch(() => null),
      fetchCol('shared_pairings').catch(() => null),
      fetchCol('invites').catch(() => null),
      fetchCol('clubs').catch(() => null),
      fetchCol('club_sessions').catch(() => null),
    ]);

  // Create rolling system backup (max 2 kept; oldest auto-deleted) BEFORE mutating or deleting anything
  const backup = await createRollingResetBackup(
    {
      profiles: serializeSnapDocs(profilesSnap),
      memberships: serializeSnapDocs(membershipsSnap),
      whatsapp_members: serializeSnapDocs(whatsappSnap),
      polls_events: serializeSnapDocs(pollsSnap),
      poll_votes: serializeSnapDocs(votesSnap),
      clubs: serializeSnapDocs(clubsSnap),
      club_sessions: serializeSnapDocs(sessionsSnap),
      invites: serializeSnapDocs(invitesSnap),
      shared_pairings: serializeSnapDocs(pairingsSnap),
      notifications: serializeSnapDocs(notifSnap),
    },
    auth.currentUser?.email || 'system'
  );

  const profileByUid = new Map<string, Record<string, unknown>>();
  profilesSnap.docs.forEach((d) => {
    const data = d.data();
    const uid = String(data.uid || d.id);
    profileByUid.set(uid, data);
    const email = String(data.email || '').toLowerCase().trim();
    const contactEmail = String(data.contactEmail || '').toLowerCase().trim();
    if (preservedAdminEmails.has(email) || preservedAdminEmails.has(contactEmail)) {
      preservedAdminUids.add(uid);
    }
  });

  // Migrate any legacy non-super-admin club managers from memberships -> access_grants before wiping memberships
  let migratedManagers = 0;
  const nowIso = new Date().toISOString();
  for (const mDoc of membershipsSnap.docs) {
    const m = mDoc.data();
    const accessLevel = Number(m.accessLevel || 0);
    if (accessLevel < AccessLevel.STAFF) continue;
    const uid = String(m.uid || '').trim();
    const clubId = String(m.clubId || '').trim();
    if (!uid || !clubId) continue;

    const prof = profileByUid.get(uid);
    const email = String(prof?.email || m.contactEmail || '').toLowerCase().trim();
    preservedAdminUids.add(uid);
    if (email) preservedAdminEmails.add(email);

    if (superEmails.has(email) || existingClubGrants.has(`${uid}:${clubId}`)) continue;
    const displayName =
      String(m.displayName || '').trim() ||
      [prof?.firstName, prof?.lastName].filter(Boolean).join(' ').trim() ||
      undefined;
    try {
      await saveAccessGrant({
        id: `${uid}_CLUB_${clubId}`,
        uid,
        email: email || undefined,
        displayName,
        tier: accessLevel >= AccessLevel.CLUB_ADMIN ? ManagementTier.CLUB_COORDINATOR : ManagementTier.INSTRUCTOR,
        scope: { type: 'CLUB', clubId },
        expiresAt: null,
        reason: 'שמירת הרשאת ניהול בעת איפוס להשקה',
        grantedByUid: auth.currentUser?.uid || 'SYSTEM_CLEAN_RESET',
        grantedByEmail: auth.currentUser?.email || undefined,
        createdAt: nowIso,
        isActive: true,
      });
      existingClubGrants.add(`${uid}:${clubId}`);
      migratedManagers += 1;
    } catch (err) {
      addLog(`Clean reset: failed migrating manager ${uid} for ${clubId}: ${err}`, 'WARN');
    }
  }

  // Delete ALL memberships, WhatsApp roster, polls, votes, invites, shared pairings, notifications
  const deletedMemberships = await deleteDocsInBatches(membershipsSnap.docs.map((d) => d.ref));
  const deletedWhatsAppDocs = await deleteDocsInBatches(whatsappSnap.docs.map((d) => d.ref));
  const deletedPolls = await deleteDocsInBatches(pollsSnap.docs.map((d) => d.ref));
  const deletedVotes = await deleteDocsInBatches(votesSnap.docs.map((d) => d.ref));

  const miscRefs = [
    ...(notifSnap?.docs || []).map((d) => d.ref),
    ...(pairingsSnap?.docs || []).map((d) => d.ref),
    ...(invitesSnap?.docs || []).map((d) => d.ref),
    ...(sessionsSnap?.docs || []).map((d) => d.ref),
  ];
  const deletedMiscDocs = await deleteDocsInBatches(miscRefs);

  // Profiles: delete non-admins; strip photoURL & isSkipper from preserved admins so next poll pulls fresh info
  const profileRefsToDelete: Array<ReturnType<typeof doc>> = [];
  for (const pDoc of profilesSnap.docs) {
    const data = pDoc.data();
    const uid = String(data.uid || pDoc.id);
    const email = String(data.email || '').toLowerCase().trim();
    const contactEmail = String(data.contactEmail || '').toLowerCase().trim();
    const isPreserved =
      preservedAdminUids.has(uid) ||
      preservedAdminEmails.has(email) ||
      preservedAdminEmails.has(contactEmail);

    if (!isPreserved) {
      profileRefsToDelete.push(pDoc.ref);
    } else if (typeof data.uid === 'string' && typeof data.firstName === 'string' && typeof data.lastName === 'string') {
      await updateDoc(pDoc.ref, { photoURL: deleteField(), isSkipper: false }).catch((err) => {
        addLog(`Clean reset: could not strip photo for admin ${uid}: ${err}`, 'WARN');
      });
    }
  }
  const deletedProfiles = await deleteDocsInBatches(profileRefsToDelete);

  // Reset per-club poll overrides / hidden polls / activePollId while preserving linkedGroups & club settings
  let cleanedClubs = 0;
  for (const cDoc of clubsSnap?.docs || []) {
    const data = cDoc.data();
    if (!data?.whatsappConfig || typeof data.whatsappConfig !== 'object') continue;
    try {
      await setDoc(
        cDoc.ref,
        { whatsappConfig: { pollRoleOverrides: {}, pollColors: {}, hiddenPollIds: [], activePollId: null } },
        { merge: true }
      );
      cleanedClubs += 1;
    } catch (err) {
      addLog(`Clean reset: could not clean whatsappConfig for club ${cDoc.id}: ${err}`, 'WARN');
    }
  }

  clearLocalPollCaches();
  clearProfileMemCache();
  clearSharedWhatsAppCaches();

  const store = useAppStore.getState();
  const nextSessions: typeof store.sessions = {};
  Object.entries(store.sessions).forEach(([clubId, sess]) => {
    nextSessions[clubId] = { ...sess, presentPersonIds: [], teams: [] };
  });

  useAppStore.setState({
    people: [],
    memberships: [],
    sessions: nextSessions,
    snapshots: {},
    notifications: [],
    unreadCount: 0,
    voteAlertsByClub: {},
    invites: [],
    attendanceHistories: {},
    attendanceRedoHistories: {},
    pairingDirtyByClub: {},
    userProfile: store.userProfile
      ? { ...store.userProfile, photoURL: undefined, isSkipper: false }
      : store.userProfile,
  });

  addLog(
    `Launch clean reset completed: memberships=${deletedMemberships}, wa=${deletedWhatsAppDocs}, polls=${deletedPolls}, votes=${deletedVotes}, profiles=${deletedProfiles}, misc=${deletedMiscDocs}, migratedManagers=${migratedManagers}, cleanedClubs=${cleanedClubs}`,
    'SYNC'
  );

  return {
    deletedMemberships,
    deletedWhatsAppDocs,
    deletedPolls,
    deletedVotes,
    deletedProfiles,
    deletedMiscDocs,
    migratedManagers,
    preservedAdmins: preservedAdminUids.size,
    cleanedClubs,
    backup,
  };
};
