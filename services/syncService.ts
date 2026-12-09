import { auth, db } from '../firebase';
import { doc, getDoc, getDocs, getDocsFromServer, setDoc, collection, query, where, onSnapshot, Unsubscribe, addDoc } from 'firebase/firestore';
import { useAppStore } from '../store';
import { Person, ClubID, MembershipStatus, Role, AccessLevel, Gender } from '../types';
import { fetchCloudClubsCatalog, syncStrandedLocalClubsToCloud } from './auth/superAdminService';
import { fetchGlobalLocations } from './scheduleService';
import { hydratePeopleFromMemberships } from './membershipHydration';
import { clearCrossClubEnrichmentCache, enrichPeopleAcrossClubs } from './crossClubEnrichmentService';
import { resolveEffectiveClubAccess } from './auth/rbacService';
import { recordClubAttendance } from './clubAttendanceService';
import { addLog, downloadSystemLogs, registerTelemetryProvider } from './logging/systemLogger';
import { withTimeout } from './firestoreTimeout';
import {
  acquireManagedSubscription,
  hasHydratedClubSubscription,
  markClubSubscriptionHydrated,
} from './clubSubscriptionManager';

export { addLog, downloadSystemLogs, recordClubAttendance };

registerTelemetryProvider(() => {
  const s = useAppStore.getState();
  return {
    activeClub: s.activeClub, syncStatus: s.syncStatus, clubsCount: s.clubs.length,
    peopleCount: s.people.length,
    clubPeopleCount: s.activeClub ? s.people.filter((p) => p.clubId === s.activeClub).length : 0,
    presentCount: (s.activeClub ? s.sessions[s.activeClub]?.presentPersonIds?.length : 0) || 0,
    notificationsCount: s.notifications.length,
    authenticated: Boolean(s.user), isSuperAdmin: Boolean(s.user?.isAdmin),
    authInitialized: s.authInitialized, isLoadingResources: s.isLoadingResources,
    membershipsCount: s.memberships.length, accessGrantsCount: s.accessGrants.length,
    locationsCount: s.locations.length, authError: Boolean(s.authError),
  } as Record<string, unknown>;
});

let inflightGlobalConfig: Promise<void> | null = null;
let lastGlobalConfigTs = 0;

const getHydrateOptions = (clubId: ClubID) => {
    const s = useAppStore.getState();
    const club = s.clubs.find((c) => c.id === clubId) || null;
    const access = resolveEffectiveClubAccess({
        userEmail: s.user?.email, isSuperAdmin: Boolean(s.user?.isAdmin), isOwner: Boolean(s.user?.isOwner),
        memberships: s.memberships, accessGrants: s.accessGrants, club, activeClubId: clubId,
    });
    return {
        isSuperAdmin: Boolean(s.user?.isAdmin),
        includeSensitive: access.permissions.has('view_medical') || access.permissions.has('view_phones'),
    };
};

export const subscribeToClubData = (clubId: ClubID): Unsubscribe => {
    const uid = auth.currentUser?.uid || 'anon';
    const subKey = `club-data:${uid}:${clubId}`;
    return acquireManagedSubscription(subKey, () => {
        const { setPeople, setSyncStatus, setInitialLoading } = useAppStore.getState();
        const alreadyHydrated = hasHydratedClubSubscription(subKey);
        addLog(`Starting reactive subscription for club: ${clubId}`, 'SYNC');
        setSyncStatus('SYNCING');
        if (!alreadyHydrated) setInitialLoading(true);
        const membershipsQuery = query(collection(db, 'memberships'), where('clubId', '==', clubId), where('status', '==', MembershipStatus.ACTIVE));
        return onSnapshot(membershipsQuery, async (snapshot) => {
            const opts = getHydrateOptions(clubId);
            const rawPeople = await hydratePeopleFromMemberships(snapshot.docs.map(d => d.data()), opts);
            const peopleList = await enrichPeopleAcrossClubs(clubId, rawPeople, opts.includeSensitive).catch(() => rawPeople);
            markClubSubscriptionHydrated(subKey);
            setPeople(peopleList);
            setSyncStatus('SYNCED');
            setInitialLoading(false);
            const missingPhone = peopleList.filter((p) => !p.phone).length;
            const unassigned = peopleList.filter((p) => p.role === Role.UNASSIGNED).length;
            addLog(`Synced ${peopleList.length} participants for ${clubId}`, 'SYNC', {
                rawDocs: snapshot.size,
                missingPhone,
                unassigned,
            });
        }, (err) => {
            addLog(`Subscription error (${clubId}): ${err}`, 'ERROR');
            setSyncStatus('OFFLINE');
            setInitialLoading(false);
        });
    });
};

export const forceFullSync = async (uid?: string, clubId?: ClubID | null): Promise<number> => {
    const store = useAppStore.getState();
    store.setSyncStatus('SYNCING');
    addLog('Manual full sync triggered', 'SYNC', { clubId: clubId || null });
    try {
        await fetchGlobalConfig(true);
        if (uid) await store.loadUserResources(uid);
        let syncedCount = 0;
        if (clubId) {
            clearCrossClubEnrichmentCache();
            const q = query(collection(db, 'memberships'), where('clubId', '==', clubId), where('status', '==', MembershipStatus.ACTIVE));
            const snap = await getDocsFromServer(q).catch(() => getDocs(q));
            const opts = getHydrateOptions(clubId);
            const rawPeople = await hydratePeopleFromMemberships(snap.docs.map(d => d.data()), opts);
            const peopleList = await enrichPeopleAcrossClubs(clubId, rawPeople, opts.includeSensitive).catch(() => rawPeople);
            store.setPeople(peopleList);
            syncedCount = peopleList.length;
        }
        window.dispatchEvent(new CustomEvent('teamplaner:sync-refresh'));
        store.setSyncStatus('SYNCED');
        addLog('Manual full sync completed', 'SYNC', { clubId: clubId || null, syncedCount });
        store.addNotification(clubId ? `הנתונים סונכרנו מול השרת (${syncedCount} משתתפים בחוג)` : 'הנתונים סונכרנו מול השרת', 'SUCCESS');
        return syncedCount;
    } catch (error) {
        addLog(`Manual sync failed: ${error}`, 'ERROR');
        store.setSyncStatus('ERROR');
        store.addNotification('שגיאה בסנכרון מול מסד הנתונים', 'WARN');
        return 0;
    }
};

export const addPersonToClubCloud = async (clubId: ClubID, person: Person) => {
    try {
        const docRef = doc(db, 'memberships', `${clubId}_${person.id}`);
        const payload: Record<string, any> = {
            uid: person.id, clubId, displayName: person.name,
            firstName: person.firstName || person.name.split(' ')[0] || '',
            lastName: person.lastName || person.name.split(' ').slice(1).join(' ') || '',
            gender: person.gender || Gender.MALE, role: person.role, rank: person.rank ?? 3,
            isSkipper: Boolean(person.isSkipper), phone: person.phone || '', notes: person.notes || '',
            tags: person.tags || [], mustPairWith: person.mustPairWith || [],
            preferPairWith: person.preferPairWith || [], cannotPairWith: person.cannotPairWith || [],
            status: MembershipStatus.ACTIVE, lastUpdate: new Date().toISOString(),
        };
        if (person.photoURL) payload.photoURL = person.photoURL;
        if (typeof person.attendanceCount === 'number') payload.attendanceCount = person.attendanceCount;
        payload.preferredBoatType = person.preferredBoatType || '';
        if (person.genderConstraint) payload.genderConstraint = person.genderConstraint;
        if (person.roleUpdatedAt) payload.roleUpdatedAt = person.roleUpdatedAt;
        if (typeof person.needsManagerReview === 'boolean') payload.needsManagerReview = person.needsManagerReview;
        if (person.managerReviewedAt !== undefined) payload.managerReviewedAt = person.managerReviewedAt || '';
        await setDoc(docRef, payload, { merge: true });
        clearCrossClubEnrichmentCache(clubId);
        addLog(`Person ${person.name} (${person.id}) synced to club ${clubId}`, 'SYNC', { role: person.role });
    } catch (error) {
        addLog(`Failed to sync person to club cloud: ${error}`, 'ERROR');
        throw error;
    }
};

export const ensureAdminMembership = async (clubId: ClubID, user: { uid: string; email: string; isAdmin: boolean }) => {
    if (!user || !clubId) return;
    try {
        const docRef = doc(db, 'memberships', `${clubId}_${user.uid}`);
        const snap = await getDoc(docRef);
        if (!snap.exists()) {
            await setDoc(docRef, { uid: user.uid, clubId, role: Role.INSTRUCTOR, accessLevel: AccessLevel.CLUB_ADMIN, status: MembershipStatus.ACTIVE, joinedClubDate: new Date().toISOString(), rank: 5, lastUpdate: new Date().toISOString() });
            addLog(`Created admin membership for ${clubId}`, 'SYNC');
        }
    } catch (error) { addLog(`Error ensuring admin membership: ${error}`, 'ERROR'); }
};

export const fetchGlobalConfig = async (force = false) => {
    if (!auth.currentUser?.emailVerified) return;
    if (inflightGlobalConfig) return inflightGlobalConfig;
    if (!force && Date.now() - lastGlobalConfigTs < 3000) return;
    inflightGlobalConfig = (async () => {
        const { setGlobalConfig, mergeCloudClubs, setLocations, user } = useAppStore.getState();
        try {
            const docSnap = await withTimeout(getDoc(doc(db, 'config', 'global')), 6000, 'config/global').catch(() => null);
            if (docSnap?.exists()) {
                const d = docSnap.data();
                setGlobalConfig({ superAdmins: d.superAdmins || [], protectedAdmins: d.protectedAdmins || [], permissions: d.permissions || [] });
            }
            const [catalog, locs] = await Promise.all([
                withTimeout(fetchCloudClubsCatalog(), 6000, 'clubs catalog').catch(() => null),
                withTimeout(fetchGlobalLocations(), 6000, 'locations catalog').catch(() => null),
            ]);
            if (catalog) {
                const clubs = user?.isAdmin
                    ? await withTimeout(
                        syncStrandedLocalClubsToCloud(useAppStore.getState().clubs, catalog.clubs, catalog.deletedIds),
                        6000,
                        'sync stranded clubs'
                      ).catch(() => catalog.clubs)
                    : catalog.clubs;
                mergeCloudClubs(clubs, catalog.deletedIds);
            }
            if (locs) setLocations(locs);
            lastGlobalConfigTs = Date.now();
            addLog('Global config fetched', 'SYNC', { clubs: catalog?.clubs.length ?? 0, locations: locs?.length ?? 0 });
        } catch (error) { addLog(`Global config fetch error: ${error}`, 'ERROR'); }
        finally { inflightGlobalConfig = null; }
    })();
    return inflightGlobalConfig;
};

export const sendNotificationToClub = async (clubId: ClubID, message: string, type: 'INFO' | 'SUCCESS' | 'WARN' = 'INFO', senderId?: string) => {
    try { await addDoc(collection(db, 'notifications'), { clubId, message, type, senderId: senderId || null, timestamp: new Date().toISOString(), read: false }); }
    catch (e) { addLog(`Failed to send notification: ${e}`, 'ERROR'); }
};
