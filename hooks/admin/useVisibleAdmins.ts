import { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAppStore } from '../../store';
import { usePermissions } from '../usePermissions';
import { AccessLevel, ClubMembership } from '../../types';
import { AccessGrant, ManagementTier } from '../../types/rbac';
import { isGrantActive } from '../../services/auth/rbacService';
import {
  buildTargetTierIndex,
  canViewerManageTargetTier,
  canViewerSeeTargetTier,
  getSuperAdminEntryTier,
  membershipEffectiveTier,
} from '../../services/auth/adminHierarchyVisibility';

export const useVisibleAdmins = () => {
  const { superAdmins, protectedAdmins, clubs, user } = useAppStore();
  const { highestTier: viewerTier } = usePermissions();
  const [clubAdmins, setClubAdmins] = useState<ClubMembership[]>([]);
  const [grants, setGrants] = useState<AccessGrant[]>([]);
  const [profileEmailsByUid, setProfileEmailsByUid] = useState<Record<string, string>>({});
  const [resolvingProfiles, setResolvingProfiles] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const allSuperAdmins = useMemo(
    () => Array.from(new Set([...protectedAdmins, ...superAdmins])),
    [protectedAdmins, superAdmins]
  );

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    setError(null);
    const q = query(collection(db, 'memberships'), where('accessLevel', '>=', AccessLevel.STAFF), limit(100));
    const unsubMembers = onSnapshot(
      q,
      (snap) => {
        setClubAdmins(snap.docs.map((d) => d.data() as ClubMembership));
        setLoading(false);
      },
      () => {
        setError('אין הרשאה מספקת לשליפת רשימת המנהלים.');
        setLoading(false);
      }
    );
    const grantsQ = query(collection(db, 'access_grants'), where('isActive', '==', true), limit(100));
    const unsubGrants = onSnapshot(
      grantsQ,
      (snap) => setGrants(snap.docs.map((d) => d.data() as AccessGrant).filter((g) => isGrantActive(g))),
      () => setGrants([])
    );
    return () => { unsubMembers(); unsubGrants(); };
  }, [user]);

  useEffect(() => {
    if (viewerTier >= ManagementTier.APP_OWNER || clubAdmins.length === 0) {
      setResolvingProfiles(false);
      return;
    }
    const uidsToLookup = Array.from(new Set(clubAdmins.map((m) => m.uid))).filter(
      (uid) => uid && !uid.includes('@') && !(uid in profileEmailsByUid)
    );
    if (uidsToLookup.length === 0) {
      setResolvingProfiles(false);
      return;
    }
    let cancelled = false;
    setResolvingProfiles(true);
    Promise.all(
      uidsToLookup.map(async (uid) => {
        try {
          const snap = await getDoc(doc(db, 'profiles', uid));
          const data = snap.exists() ? snap.data() : null;
          return [uid, String(data?.email || data?.contactEmail || '').toLowerCase().trim()] as const;
        } catch {
          return [uid, ''] as const;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      setProfileEmailsByUid((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
      setResolvingProfiles(false);
    });
    return () => { cancelled = true; };
  }, [viewerTier, clubAdmins, profileEmailsByUid]);

  const tierIndex = useMemo(
    () => buildTargetTierIndex({ protectedAdmins, superAdmins, grants, clubAdmins, profileEmailsByUid, currentUser: user }),
    [protectedAdmins, superAdmins, grants, clubAdmins, profileEmailsByUid, user]
  );

  const visibleSuperAdmins = useMemo(
    () =>
      allSuperAdmins
        .map((email) => {
          const targetTier = tierIndex.getTierForTarget(undefined, email, getSuperAdminEntryTier(email, protectedAdmins));
          return {
            email,
            isProtected: targetTier >= ManagementTier.APP_OWNER,
            canRemove: targetTier < ManagementTier.APP_OWNER && canViewerManageTargetTier(viewerTier, targetTier),
            visible: canViewerSeeTargetTier(viewerTier, targetTier),
          };
        })
        .filter((item) => item.visible),
    [allSuperAdmins, tierIndex, protectedAdmins, viewerTier]
  );

  const visibleGrants = useMemo(
    () =>
      grants
        .map((grant) => {
          const targetTier = tierIndex.getTierForTarget(grant.uid, grant.email, grant.tier);
          return {
            grant,
            canRevoke: canViewerManageTargetTier(viewerTier, targetTier),
            visible: canViewerSeeTargetTier(viewerTier, targetTier),
          };
        })
        .filter((item) => item.visible),
    [grants, tierIndex, viewerTier]
  );

  const visibleClubAdmins = useMemo(() => {
    if (resolvingProfiles && viewerTier < ManagementTier.APP_OWNER) return [];
    return clubAdmins
      .map((membership) => {
        const raw = membership as ClubMembership & { email?: string; contactEmail?: string };
        const email = raw.email || raw.contactEmail || profileEmailsByUid[membership.uid];
        const targetTier = tierIndex.getTierForTarget(membership.uid, email, membershipEffectiveTier(membership));
        return {
          membership,
          canRemove: canViewerManageTargetTier(viewerTier, targetTier),
          visible: canViewerSeeTargetTier(viewerTier, targetTier),
        };
      })
      .filter((item) => item.visible);
  }, [clubAdmins, profileEmailsByUid, resolvingProfiles, tierIndex, viewerTier]);

  return {
    clubs,
    visibleSuperAdmins,
    visibleGrants,
    visibleClubAdmins,
    loading: loading || resolvingProfiles,
    error,
  };
};
