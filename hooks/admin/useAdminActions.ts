import { useState } from 'react';
import { useAppStore } from '../../store';
import { addSuperAdminToCloud, removeSuperAdminFromCloud } from '../../services/auth/superAdminService';
import { setClubAccessLevel } from '../../services/auth/clubAdminService';
import { revokeAccessGrant, saveAccessGrant } from '../../services/auth/accessGrantService';
import { canAssignGrant, tierToLegacyAccessLevel } from '../../services/auth/rbacService';
import { isTargetHiddenFromViewerByEmail } from '../../services/auth/adminHierarchyVisibility';
import { AccessLevel, ClubID, Role, Person, Gender } from '../../types';
import { AccessGrant, ManagementTier } from '../../types/rbac';
import { TIER_DEFAULT_PERMISSIONS } from '../../config/rbacPresets';
import { usePermissions } from '../usePermissions';
import { addLog, addPersonToClubCloud } from '../../services/syncService';
import { RoleAssignmentPayload } from '../../components/admin/RoleAssignmentModal';

export const useAdminActions = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user, protectedAdmins, superAdmins, addSuperAdmin, removeSuperAdmin } = useAppStore();
  const { highestTier: grantorTier, permissions: grantorPermissions } = usePermissions();

  const promoteToSuper = async (email: string) => {
    setIsProcessing(true);
    setError(null);
    try {
      if (grantorTier < ManagementTier.APP_OWNER) {
        throw new Error('אין הרשאה למנות מנהל על.');
      }
      await addSuperAdminToCloud(email);
      addSuperAdmin(email);
      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to promote to Super Admin');
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  const demoteSuper = async (email: string) => {
    setIsProcessing(true);
    setError(null);
    try {
      if (grantorTier < ManagementTier.APP_OWNER) {
        throw new Error('אין הרשאה להסיר מנהל על.');
      }
      await removeSuperAdminFromCloud(email, protectedAdmins);
      removeSuperAdmin(email);
      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to demote Super Admin');
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  const updateClubLevel = async (clubId: ClubID, uid: string, level: AccessLevel) => {
    setIsProcessing(true);
    setError(null);
    try {
      if (uid.includes('@') && isTargetHiddenFromViewerByEmail(uid, grantorTier, protectedAdmins, superAdmins)) {
        throw new Error('אין הרשאה לשנות הרשאות של מנהל בדרגה זו.');
      }
      addLog(`Updating Club Level for ${uid} to ${level}`, 'INFO');
      await setClubAccessLevel(clubId, uid, level);

      if (level >= AccessLevel.STAFF) {
        const newRole = level >= AccessLevel.CLUB_ADMIN ? Role.INSTRUCTOR : Role.VOLUNTEER;
        const displayName = uid.includes('@') ? uid.split('@')[0] : 'מנהל חדש';
        const skeleton: Person = { id: uid, clubId, name: displayName, gender: Gender.MALE, role: newRole, rank: 5, isSkipper: true };
        await addPersonToClubCloud(clubId, skeleton);
      }
      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to update Club Access Level');
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  const assignHierarchicalGrant = async (
    target: { uid?: string; email: string; name?: string },
    payload: RoleAssignmentPayload
  ) => {
    if (!user) return false;
    setIsProcessing(true);
    setError(null);
    try {
      if (isTargetHiddenFromViewerByEmail(target.email, grantorTier, protectedAdmins, superAdmins)) {
        throw new Error('אין הרשאה לשנות הרשאות של מנהל בדרגה זו.');
      }
      const requested = Array.from(new Set([...(TIER_DEFAULT_PERMISSIONS[payload.tier] || []), ...payload.customAllow]))
        .filter((p) => !payload.customDeny.includes(p));
      const check = canAssignGrant({
        grantorTier, grantorPermissions, targetTier: payload.tier,
        requestedPermissions: requested, isTemporary: Boolean(payload.expiresAt),
      });
      if (!check.allowed) throw new Error(check.reason || 'אין הרשאה לבצע פעולה זו');

      const targetUid = target.uid || target.email.toLowerCase().trim();
      const scopeKey = payload.scope.clubId || payload.scope.domainId || payload.scope.regionId || 'global';
      const grant: AccessGrant = {
        id: payload.expiresAt ? '' : `${targetUid.replace(/[^a-zA-Z0-9_-]/g, '_')}_${payload.scope.type}_${scopeKey}`,
        uid: targetUid,
        email: target.email.toLowerCase().trim(),
        displayName: target.name,
        tier: payload.tier,
        scope: payload.scope,
        customAllow: payload.customAllow,
        customDeny: payload.customDeny,
        expiresAt: payload.expiresAt || null,
        reason: payload.reason,
        grantedByUid: user.uid,
        grantedByEmail: user.email,
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      await saveAccessGrant(grant);

      if (!payload.expiresAt && payload.scope.type === 'GLOBAL' && payload.tier >= ManagementTier.GLOBAL_ADMIN) {
        await addSuperAdminToCloud(target.email);
        addSuperAdmin(target.email);
      } else if (!payload.expiresAt && payload.scope.type === 'CLUB' && payload.scope.clubId) {
        await setClubAccessLevel(payload.scope.clubId, targetUid, tierToLegacyAccessLevel(payload.tier));
      }
      return true;
    } catch (err: any) {
      setError(err.message || 'שגיאה בשמירת ההרשאה');
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  const revokeGrantAction = async (grantId: string) => {
    if (!user) return false;
    setIsProcessing(true);
    setError(null);
    try {
      await revokeAccessGrant(grantId, user.uid, user.email);
      return true;
    } catch (err: any) {
      setError(err.message || 'שגיאה בביטול ההרשאה');
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    promoteToSuper, demoteSuper, updateClubLevel, assignHierarchicalGrant, revokeGrantAction,
    isProcessing, error, setError,
  };
};
