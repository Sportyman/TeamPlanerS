import React, { useMemo, useState } from 'react';
import { X, Save, Loader2, Clock, Shield, AlertCircle } from 'lucide-react';
import { ClubID } from '../../types';
import { AccessScope, ManagementTier, PermissionKey, ScopeType } from '../../types/rbac';
import { TIER_DEFAULT_PERMISSIONS, TIER_LABELS_HE } from '../../config/rbacPresets';
import { canAssignGrant } from '../../services/auth/rbacService';
import { usePermissions } from '../../hooks/usePermissions';
import { useAppStore } from '../../store';
import { PermissionCheckboxes } from './PermissionCheckboxes';

export interface RoleAssignmentPayload {
  tier: ManagementTier;
  scope: AccessScope;
  customAllow: PermissionKey[];
  customDeny: PermissionKey[];
  expiresAt?: string | null;
  reason?: string;
}

interface RoleAssignmentModalProps {
  user: { uid?: string; email: string; name?: string };
  onClose: () => void;
  onConfirm: (data: RoleAssignmentPayload) => Promise<void>;
  isProcessing: boolean;
}

const ASSIGNABLE_TIERS: ManagementTier[] = [
  ManagementTier.INSTRUCTOR,
  ManagementTier.CLUB_COORDINATOR,
  ManagementTier.DOMAIN_COORDINATOR,
  ManagementTier.REGIONAL_ADMIN,
  ManagementTier.GLOBAL_ADMIN,
];

export const RoleAssignmentModal: React.FC<RoleAssignmentModalProps> = ({ user, onClose, onConfirm, isProcessing }) => {
  const { clubs } = useAppStore();
  const { highestTier: grantorTier, permissions: grantorPermissions, isOwner } = usePermissions();

  const availableTiers = useMemo(
    () => ASSIGNABLE_TIERS.filter((t) => (isOwner ? true : t < grantorTier)),
    [isOwner, grantorTier]
  );

  const [tier, setTier] = useState<ManagementTier>(availableTiers[0] || ManagementTier.INSTRUCTOR);
  const [scopeType, setScopeType] = useState<ScopeType>('CLUB');
  const [clubId, setClubId] = useState<ClubID>(clubs[0]?.id || '');
  const [regionId, setRegionId] = useState('tel-aviv');
  const [domainId, setDomainId] = useState('sailing');
  const [customAllow, setCustomAllow] = useState<PermissionKey[]>([]);
  const [customDeny, setCustomDeny] = useState<PermissionKey[]>([]);
  const [isTemporary, setIsTemporary] = useState(false);
  const [ttlDays, setTtlDays] = useState<number>(7);
  const [reason, setReason] = useState('');

  const handleTierChange = (nextTier: ManagementTier) => {
    setTier(nextTier);
    setCustomAllow([]);
    setCustomDeny([]);
    if (nextTier >= ManagementTier.GLOBAL_ADMIN) setScopeType('GLOBAL');
    else if (nextTier === ManagementTier.REGIONAL_ADMIN) setScopeType('REGION');
    else if (nextTier === ManagementTier.DOMAIN_COORDINATOR) setScopeType('DOMAIN');
    else setScopeType('CLUB');
  };

  const requestedPermissions = useMemo(() => {
    const set = new Set<PermissionKey>(TIER_DEFAULT_PERMISSIONS[tier] || []);
    customAllow.forEach((p) => set.add(p));
    customDeny.forEach((p) => set.delete(p));
    return Array.from(set);
  }, [tier, customAllow, customDeny]);

  const grantCheck = useMemo(
    () => canAssignGrant({ grantorTier, grantorPermissions, targetTier: tier, requestedPermissions, isTemporary }),
    [grantorTier, grantorPermissions, tier, requestedPermissions, isTemporary]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantCheck.allowed) return;
    const scope: AccessScope =
      scopeType === 'GLOBAL' ? { type: 'GLOBAL' } :
      scopeType === 'REGION' ? { type: 'REGION', regionId: regionId.trim() || 'tel-aviv' } :
      scopeType === 'DOMAIN' ? { type: 'DOMAIN', domainId: domainId.trim() || 'sailing', regionId: regionId.trim() || undefined } :
      { type: 'CLUB', clubId };

    const expiresAt = isTemporary ? new Date(Date.now() + Math.max(1, ttlDays) * 24 * 60 * 60 * 1000).toISOString() : null;
    onConfirm({ tier, scope, customAllow, customDeny, expiresAt, reason: reason.trim() || undefined });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2"><Shield size={20} className="text-brand-600" /> הגדרת הרשאות והאצלת סמכות</h3>
            <p className="text-slate-500 text-xs mt-1">עבור: <span className="font-bold text-brand-700">{user.name || user.email}</span></p>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-slate-400 hover:text-slate-800 rounded-full hover:bg-slate-200"><X size={22} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest">דרגת ניהול</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {availableTiers.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleTierChange(t)}
                  className={`p-3 rounded-2xl border-2 text-right text-sm font-bold transition-all ${
                    tier === t ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-100 text-slate-600 hover:border-slate-200'
                  }`}
                >
                  {TIER_LABELS_HE[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest">תחום אחריות (Scope)</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['CLUB', 'DOMAIN', 'REGION', 'GLOBAL'] as ScopeType[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={s === 'GLOBAL' && !isOwner && grantorTier < ManagementTier.GLOBAL_ADMIN}
                  onClick={() => setScopeType(s)}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors disabled:opacity-40 ${
                    scopeType === s ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {s === 'CLUB' ? 'חוג ספציפי' : s === 'DOMAIN' ? 'תחום אזורי' : s === 'REGION' ? 'אזורי' : 'ארצי / גלובלי'}
                </button>
              ))}
            </div>
            {scopeType === 'CLUB' && (
              <select value={clubId} onChange={(e) => setClubId(e.target.value)} className="w-full p-3 border border-slate-200 rounded-xl font-bold text-sm">
                {clubs.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            )}
            {(scopeType === 'REGION' || scopeType === 'DOMAIN') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="text" value={regionId} onChange={(e) => setRegionId(e.target.value)} placeholder="מזהה אזור (למשל tel-aviv)" className="p-2.5 border border-slate-200 rounded-xl text-sm font-semibold" />
                {scopeType === 'DOMAIN' && (
                  <input type="text" value={domainId} onChange={(e) => setDomainId(e.target.value)} placeholder="תחום (למשל sailing / kayak)" className="p-2.5 border border-slate-200 rounded-xl text-sm font-semibold" />
                )}
              </div>
            )}
          </div>

          <PermissionCheckboxes
            tier={tier}
            customAllow={customAllow}
            customDeny={customDeny}
            isTemporary={isTemporary}
            isOwner={isOwner}
            grantorPermissions={grantorPermissions}
            onChange={(a, d) => { setCustomAllow(a); setCustomDeny(d); }}
          />

          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer font-bold text-sm text-amber-900">
              <input type="checkbox" checked={isTemporary} onChange={(e) => setIsTemporary(e.target.checked)} className="w-4 h-4 text-amber-600 rounded" />
              <Clock size={16} />
              <span>הרשאה זמנית (מילוי מקום / החלפה בחופשה)</span>
            </label>
            {isTemporary && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select value={ttlDays} onChange={(e) => setTtlDays(Number(e.target.value))} className="p-2.5 bg-white border border-amber-200 rounded-xl text-xs font-bold">
                  <option value={1}>תוקף: יום אחד (24 שעות)</option>
                  <option value={3}>תוקף: 3 ימים</option>
                  <option value={7}>תוקף: שבוע</option>
                  <option value={14}>תוקף: שבועיים</option>
                  <option value={30}>תוקף: חודש</option>
                </select>
                <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} placeholder="סיבת האצלה (לתיעוד)" className="p-2.5 bg-white border border-amber-200 rounded-xl text-xs" />
              </div>
            )}
          </div>

          {!grantCheck.allowed && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700 flex items-center gap-2">
              <AlertCircle size={16} /> {grantCheck.reason}
            </div>
          )}

          <button
            type="submit"
            disabled={isProcessing || !grantCheck.allowed}
            className="w-full bg-slate-900 hover:bg-black text-white py-4 rounded-2xl font-black text-lg shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isProcessing ? <Loader2 className="animate-spin" /> : <><Save size={20} /> אישור ושמירת הרשאה</>}
          </button>
        </form>
      </div>
    </div>
  );
};
