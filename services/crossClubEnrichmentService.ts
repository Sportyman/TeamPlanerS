import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAppStore } from '../store';
import { ClubID, Gender, MembershipStatus, Person } from '../types';
import { resolveEffectiveClubAccess } from './auth/rbacService';
import { isLegacyMockId } from './auth/superAdminService';
import { normalizePhone } from './whatsapp/contactFormatting';
import { isNumericOnlyLabel, normalizeName } from './whatsapp/pollFormatting';
import { addLog } from './logging/systemLogger';

interface CrossClubRecord {
  uid: string;
  clubId: string;
  name: string;
  firstName: string;
  lastName: string;
  phone: string;
  canonicalPhone?: string;
  normalizedName: string;
  photoURL?: string;
  notes: string;
  gender?: Gender;
}

const CACHE_TTL_MS = 180_000;
const clubRosterCache = new Map<string, { fetchedAt: number; records: CrossClubRecord[] }>();
const inflightByClub = new Map<string, Promise<CrossClubRecord[]>>();

export const clearCrossClubEnrichmentCache = (clubId?: ClubID): void => {
  if (clubId) {
    clubRosterCache.delete(clubId);
    inflightByClub.delete(clubId);
  } else {
    clubRosterCache.clear();
    inflightByClub.clear();
  }
};

const isPlaceholderName = (name?: string): boolean => {
  const trimmed = (name || '').trim();
  if (!trimmed || trimmed === 'משתמש ללא פרופיל' || trimmed.includes('@')) return true;
  return isNumericOnlyLabel(trimmed);
};

const isGenericFallbackName = (name: string): boolean => isPlaceholderName(name);

const fetchClubCrossRecords = async (clubId: ClubID): Promise<CrossClubRecord[]> => {
  const cached = clubRosterCache.get(clubId);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.records;
  const inflight = inflightByClub.get(clubId);
  if (inflight) return inflight;

  const job = (async () => {
    try {
      const q = query(
        collection(db, 'memberships'),
        where('clubId', '==', clubId),
        where('status', '==', MembershipStatus.ACTIVE)
      );
      const snap = await getDocs(q);
      const records: CrossClubRecord[] = [];
      snap.docs.forEach((d) => {
        const ms = d.data();
        const uid = String(ms.uid || '').trim();
        if (!uid || isLegacyMockId(uid)) return;
        const firstName = String(ms.firstName || '').trim();
        const lastName = String(ms.lastName || '').trim();
        const name = String(ms.displayName || `${firstName} ${lastName}`.trim() || '').trim();
        const rawPhone = String(ms.phone || '').trim();
        const canonicalPhone = rawPhone ? normalizePhone(rawPhone) || undefined : undefined;
        records.push({
          uid,
          clubId,
          name,
          firstName,
          lastName,
          phone: canonicalPhone || rawPhone,
          canonicalPhone,
          normalizedName: normalizeName(name),
          photoURL: typeof ms.photoURL === 'string' && ms.photoURL.trim() ? ms.photoURL.trim() : undefined,
          notes: String(ms.medicalNotes || ms.notes || '').trim(),
          gender: ms.gender || undefined,
        });
      });
      clubRosterCache.set(clubId, { fetchedAt: Date.now(), records });
      return records;
    } catch {
      return [];
    } finally {
      inflightByClub.delete(clubId);
    }
  })();

  inflightByClub.set(clubId, job);
  return job;
};

const getReadableOtherClubs = (activeClubId: ClubID): ClubID[] => {
  const s = useAppStore.getState();
  return s.clubs
    .filter((c) => c.id !== activeClubId && c.id !== 'shared_locations_catalog')
    .filter((club) => {
      if (s.user?.isAdmin || s.user?.isOwner) return true;
      const access = resolveEffectiveClubAccess({
        userEmail: s.user?.email,
        isSuperAdmin: Boolean(s.user?.isAdmin),
        isOwner: Boolean(s.user?.isOwner),
        memberships: s.memberships,
        accessGrants: s.accessGrants,
        club,
        activeClubId: club.id,
      });
      return access.tier >= 1 && (access.permissions.has('view_phones') || access.permissions.has('view_medical'));
    })
    .map((c) => c.id);
};

export const enrichPeopleAcrossClubs = async (
  activeClubId: ClubID,
  peopleList: Person[],
  includeSensitive: boolean
): Promise<Person[]> => {
  if (peopleList.length === 0) return peopleList;
  const needsEnrichment = peopleList.some(
    (p) =>
      isGenericFallbackName(p.name) ||
      !p.photoURL ||
      (includeSensitive && (!p.phone || !p.notes))
  );
  if (!needsEnrichment) return peopleList;

  const otherClubs = getReadableOtherClubs(activeClubId);
  if (otherClubs.length === 0) return peopleList;

  const nested = await Promise.all(otherClubs.map((cid) => fetchClubCrossRecords(cid)));
  const allRecords = nested.flat();
  if (allRecords.length === 0) return peopleList;

  const byUid = new Map<string, CrossClubRecord[]>();
  const byPhone = new Map<string, CrossClubRecord[]>();
  const byName = new Map<string, CrossClubRecord[]>();

  allRecords.forEach((rec) => {
    const uidArr = byUid.get(rec.uid) || [];
    uidArr.push(rec);
    byUid.set(rec.uid, uidArr);
    if (rec.canonicalPhone) {
      const phoneArr = byPhone.get(rec.canonicalPhone) || [];
      phoneArr.push(rec);
      byPhone.set(rec.canonicalPhone, phoneArr);
    }
    if (rec.normalizedName.length >= 4 && rec.normalizedName.includes(' ') && !isGenericFallbackName(rec.name)) {
      const nameArr = byName.get(rec.normalizedName) || [];
      nameArr.push(rec);
      byName.set(rec.normalizedName, nameArr);
    }
  });

  let enrichedCount = 0;
  const nextPeople = peopleList.map((person) => {
    const canonPhone = person.phone ? normalizePhone(person.phone) : undefined;
    const normPersonName = normalizeName(person.name);
    const nameMatches = normPersonName.length >= 4 ? byName.get(normPersonName) || [] : [];
    const distinctNameUids = new Set(nameMatches.map((m) => m.uid));
    const candidates = [
      ...(byUid.get(person.id) || []),
      ...(canonPhone ? byPhone.get(canonPhone) || [] : []),
      ...(distinctNameUids.size === 1 ? nameMatches : []),
    ];
    if (candidates.length === 0) return person;

    const bestPhone = includeSensitive && !person.phone ? candidates.find((c) => c.phone)?.phone : undefined;
    const bestNotes = includeSensitive && !person.notes ? candidates.find((c) => c.notes)?.notes : undefined;
    const bestPhoto = !person.photoURL ? candidates.find((c) => c.photoURL)?.photoURL : undefined;
    const bestNameRec = isGenericFallbackName(person.name)
      ? candidates.find((c) => c.name && !isGenericFallbackName(c.name))
      : undefined;

    if (!bestPhone && !bestNotes && !bestPhoto && !bestNameRec) return person;
    enrichedCount += 1;
    return {
      ...person,
      ...(bestNameRec ? { name: bestNameRec.name, firstName: person.firstName || bestNameRec.firstName, lastName: person.lastName || bestNameRec.lastName } : {}),
      ...(bestPhone ? { phone: bestPhone } : {}),
      ...(bestNotes ? { notes: bestNotes } : {}),
      ...(bestPhoto ? { photoURL: bestPhoto } : {}),
    };
  });

  if (enrichedCount > 0) {
    addLog(`Cross-club enriched ${enrichedCount} participants for ${activeClubId}`, 'SYNC');
  }
  return nextPeople;
};
