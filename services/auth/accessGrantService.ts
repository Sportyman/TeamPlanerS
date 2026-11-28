import { collection, doc, getDocs, getDocsFromServer, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { AccessGrant, ManagementTier } from '../../types/rbac';
import { addLog } from '../syncService';
import { withTimeout } from '../firestoreTimeout';

export const syncStaffIndexForUser = async (uid: string, clubId: string, active: boolean): Promise<void> => {
  if (!uid || uid.includes('@')) return;
  try {
    await setDoc(doc(db, 'staff_index', uid), {
      uid,
      clubId,
      active,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch {
    // Best-effort marker update for cross-club poll rules
  }
};

const sanitizeGrantPayload = (grant: AccessGrant): Record<string, unknown> => {
  const expMs = grant.expiresAt ? Date.parse(grant.expiresAt) : null;
  const payload: Record<string, unknown> = {
    id: grant.id,
    uid: grant.uid,
    tier: grant.tier,
    scope: Object.fromEntries(Object.entries(grant.scope).filter(([, v]) => Boolean(v))),
    customAllow: grant.customAllow || [],
    customDeny: grant.customDeny || [],
    expiresAt: grant.expiresAt || null,
    expiresAtMs: Number.isFinite(expMs as number) ? expMs : null,
    grantedByUid: grant.grantedByUid,
    createdAt: grant.createdAt,
    updatedAt: new Date().toISOString(),
    isActive: grant.isActive,
  };
  if (grant.email) payload.email = grant.email.toLowerCase().trim();
  if (grant.displayName) payload.displayName = grant.displayName.trim();
  if (grant.reason) payload.reason = grant.reason.trim().slice(0, 160);
  if (grant.grantedByEmail) payload.grantedByEmail = grant.grantedByEmail.toLowerCase().trim();
  return payload;
};

export const fetchUserAccessGrants = async (
  uid: string,
  email?: string,
  meta?: { ok: boolean }
): Promise<AccessGrant[]> => {
  const results = new Map<string, AccessGrant>();
  try {
    const uidQuery = query(collection(db, 'access_grants'), where('uid', '==', uid), where('isActive', '==', true));
    const byUidSnap = await withTimeout(getDocsFromServer(uidQuery), 5500, 'access_grants uid')
      .catch((err) => {
        addLog(`access_grants uid fallback to cache: ${err?.code || err?.message || err}`, 'WARN');
        return withTimeout(getDocs(uidQuery), 3000, 'access_grants uid cache');
      });
    byUidSnap.docs.forEach((d) => results.set(d.id, d.data() as AccessGrant));

    let emailOk = true;
    const normalizedEmail = email?.toLowerCase().trim();
    if (normalizedEmail) {
      const emailQuery = query(collection(db, 'access_grants'), where('email', '==', normalizedEmail), where('isActive', '==', true));
      const byEmailSnap = await withTimeout(getDocsFromServer(emailQuery), 5500, 'access_grants email')
        .catch((err) => {
          addLog(`access_grants email fallback to cache: ${err?.code || err?.message || err}`, 'WARN');
          return withTimeout(getDocs(emailQuery), 3000, 'access_grants email cache');
        });
      byEmailSnap.docs.forEach((d) => results.set(d.id, d.data() as AccessGrant));
      emailOk = !byEmailSnap.metadata.fromCache;
    }
    if (meta) meta.ok = !byUidSnap.metadata.fromCache && emailOk;
  } catch (err) {
    if (meta) meta.ok = false;
    addLog(`AccessGrants fetch skipped/restricted: ${err}`, 'WARN');
  }
  return Array.from(results.values());
};

export const saveAccessGrant = async (grant: AccessGrant): Promise<void> => {
  const grantId = grant.id || doc(collection(db, 'access_grants')).id;
  const payload = sanitizeGrantPayload({ ...grant, id: grantId });
  await setDoc(doc(db, 'access_grants', grantId), payload, { merge: true });
  if (grant.tier >= ManagementTier.INSTRUCTOR && grant.scope.clubId) {
    await syncStaffIndexForUser(grant.uid, grant.scope.clubId, grant.isActive);
  }
  await setDoc(doc(collection(db, 'permission_audit_logs')), {
    action: 'GRANT_SAVED',
    grantId,
    targetUid: grant.uid,
    targetEmail: grant.email || null,
    tier: grant.tier,
    scope: payload.scope,
    expiresAt: grant.expiresAt || null,
    reason: grant.reason || null,
    actorUid: grant.grantedByUid,
    actorEmail: grant.grantedByEmail || null,
    timestamp: new Date().toISOString(),
  }).catch(() => {});
  addLog(`Saved AccessGrant ${grantId} (tier=${grant.tier})`, 'SYNC');
};

export const revokeAccessGrant = async (grantId: string, actorUid: string, actorEmail?: string): Promise<void> => {
  await updateDoc(doc(db, 'access_grants', grantId), {
    isActive: false,
    updatedAt: new Date().toISOString(),
  });
  await setDoc(doc(collection(db, 'permission_audit_logs')), {
    action: 'GRANT_REVOKED',
    grantId,
    actorUid,
    actorEmail: actorEmail || null,
    timestamp: new Date().toISOString(),
  }).catch(() => {});
  addLog(`Revoked AccessGrant ${grantId}`, 'SYNC');
};
