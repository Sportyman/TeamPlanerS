import React from 'react';
import { Lock } from 'lucide-react';
import { NON_DELEGABLE_PERMISSIONS, PERMISSION_GROUPS, TIER_DEFAULT_PERMISSIONS } from '../../config/rbacPresets';
import { ManagementTier, PermissionKey } from '../../types/rbac';

interface PermissionCheckboxesProps {
  tier: ManagementTier;
  customAllow: PermissionKey[];
  customDeny: PermissionKey[];
  isTemporary: boolean;
  isOwner: boolean;
  grantorPermissions: Set<PermissionKey>;
  onChange: (nextAllow: PermissionKey[], nextDeny: PermissionKey[]) => void;
}

export const PermissionCheckboxes: React.FC<PermissionCheckboxesProps> = ({
  tier, customAllow, customDeny, isTemporary, isOwner, grantorPermissions, onChange,
}) => {
  const defaults = new Set<PermissionKey>(TIER_DEFAULT_PERMISSIONS[tier] || []);
  const allowSet = new Set<PermissionKey>(customAllow);
  const denySet = new Set<PermissionKey>(customDeny);

  const isChecked = (key: PermissionKey) => {
    if (isTemporary && NON_DELEGABLE_PERMISSIONS.has(key)) return false;
    return (defaults.has(key) || allowSet.has(key)) && !denySet.has(key);
  };

  const toggle = (key: PermissionKey) => {
    const currently = isChecked(key);
    const nextAllow = new Set(allowSet);
    const nextDeny = new Set(denySet);
    if (currently) {
      nextAllow.delete(key);
      if (defaults.has(key)) nextDeny.add(key);
    } else {
      nextDeny.delete(key);
      if (!defaults.has(key)) nextAllow.add(key);
    }
    onChange(Array.from(nextAllow), Array.from(nextDeny));
  };

  return (
    <div className="space-y-3">
      <div className="text-xs font-black text-slate-400 uppercase tracking-widest">פירוט הרשאות (ניתן להתאמה אישית)</div>
      <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
        {PERMISSION_GROUPS.map((group) => (
          <div key={group.id} className="bg-slate-50 border border-slate-100 rounded-2xl p-3 space-y-2">
            <div className="text-[11px] font-black text-slate-600">{group.label}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {group.items.map((item) => {
                const blockedByTtl = isTemporary && NON_DELEGABLE_PERMISSIONS.has(item.key);
                const blockedByOwner = !isOwner && !grantorPermissions.has(item.key);
                const disabled = blockedByTtl || blockedByOwner;
                const checked = isChecked(item.key);
                return (
                  <label
                    key={item.key}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-semibold transition-colors ${
                      disabled ? 'opacity-45 cursor-not-allowed bg-slate-100 border-slate-200' :
                      checked ? 'bg-white border-brand-300 text-slate-800 cursor-pointer shadow-xs' :
                      'bg-white/60 border-slate-100 text-slate-500 cursor-pointer hover:border-slate-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggle(item.key)}
                      className="w-4 h-4 text-brand-600 rounded shrink-0"
                    />
                    <span className="flex-1 leading-tight">{item.label}</span>
                    {item.sensitive && <Lock size={11} className="text-amber-600 shrink-0" />}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
