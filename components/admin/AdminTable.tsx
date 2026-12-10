import React from 'react';
import { ShieldAlert, Lock, UserX, XCircle, Loader2, Mail, User, AlertCircle, Clock } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { ClubMembership } from '../../types';
import { AccessGrant } from '../../types/rbac';
import { TIER_LABELS_HE } from '../../config/rbacPresets';
import { useVisibleAdmins } from '../../hooks/admin/useVisibleAdmins';

interface AdminTableProps {
  onRemoveSuper: (email: string) => void;
  onRemoveClubAdmin: (uid: string, clubId: string) => void;
  onRevokeGrant?: (grantId: string) => void;
}

export const AdminTable: React.FC<AdminTableProps> = ({ onRemoveSuper, onRemoveClubAdmin, onRevokeGrant }) => {
  const { clubs, visibleSuperAdmins, visibleGrants, visibleClubAdmins, loading, error } = useVisibleAdmins();

  const formatScope = (g: AccessGrant) => {
    if (g.scope.type === 'GLOBAL') return 'ארצי / גלובלי';
    if (g.scope.type === 'CLUB') return clubs.find((c) => c.id === g.scope.clubId)?.label || g.scope.clubId || 'חוג';
    if (g.scope.type === 'DOMAIN') return `תחום ${g.scope.domainId || ''} (${g.scope.regionId || 'כללי'})`;
    return `אזור ${g.scope.regionId || ''}`;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {error && (
        <div className="p-6 bg-red-50 border-2 border-red-100 rounded-3xl flex items-center gap-4 text-red-700 font-bold">
          <AlertCircle size={24} />
          <span>{error}</span>
        </div>
      )}

      {visibleSuperAdmins.length > 0 && (
        <section className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-sm text-right w-full">בעלים ומנהלי על גלובליים</h3>
          </div>
          <div className="divide-y divide-slate-50">
            {visibleSuperAdmins.map(({ email, isProtected, canRemove }) => (
              <div key={email} className="p-5 flex items-center justify-between group hover:bg-slate-50/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${isProtected ? 'bg-amber-100 text-amber-600' : 'bg-brand-100 text-brand-600'}`}>
                    {isProtected ? <Lock size={24} /> : <ShieldAlert size={24} />}
                  </div>
                  <div className="overflow-hidden">
                    <div className="font-bold text-slate-800 text-base leading-tight truncate max-w-[220px]">{email}</div>
                    <div className="flex gap-2 mt-1"><StatusBadge type={isProtected ? 'ROOT' : 'SUPER'} /></div>
                  </div>
                </div>
                {canRemove && (
                  <button onClick={() => onRemoveSuper(email)} className="p-3 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all">
                    <UserX size={24} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {visibleGrants.length > 0 && (
        <section className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-sm text-right w-full">הרשאות מדורגות והאצלות זמניות</h3>
          </div>
          <div className="divide-y divide-slate-50">
            {visibleGrants.map(({ grant: g, canRevoke }) => (
              <div key={g.id} className="p-5 flex items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                <div className="text-right space-y-1 min-w-0">
                  <div className="font-bold text-slate-800 text-base truncate">{g.displayName || g.email || g.uid}</div>
                  <div className="flex flex-wrap gap-2 items-center text-xs">
                    <StatusBadge type="CLUB_ADMIN" label={TIER_LABELS_HE[g.tier]} />
                    <span className="text-slate-500 font-semibold">{formatScope(g)}</span>
                    {g.expiresAt && (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
                        <Clock size={11} /> עד {new Date(g.expiresAt).toLocaleDateString('he-IL')}
                      </span>
                    )}
                  </div>
                </div>
                {canRevoke && onRevokeGrant && (
                  <button onClick={() => onRevokeGrant(g.id)} className="p-3 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all shrink-0" title="בטל הרשאה">
                    <XCircle size={22} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-black text-slate-800 uppercase tracking-widest text-sm text-right w-full">צוות חוגים</h3>
          {loading && <Loader2 className="animate-spin text-brand-600" size={16} />}
        </div>
        <div className="divide-y divide-slate-50">
          {visibleClubAdmins.length === 0 && !loading ? (
            <div className="p-16 text-center text-slate-400 italic bg-slate-50/50">
              <Mail size={48} className="mx-auto mb-4 opacity-10" />
              <p>אין מנהלי חוגים פעילים</p>
            </div>
          ) : (
            visibleClubAdmins.map(({ membership: m, canRemove }) => {
              const club = clubs.find((c) => c.id === m.clubId);
              const rawM = m as ClubMembership & { displayName?: string; firstName?: string; lastName?: string; photoURL?: string };
              const displayName = rawM.displayName || (rawM.firstName ? `${rawM.firstName} ${rawM.lastName || ''}`.trim() : '') || m.uid;
              return (
                <div key={m.uid + m.clubId} className="p-5 flex items-center justify-between group hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-4 text-right">
                    <div className="w-12 h-12 bg-sky-100 text-sky-600 rounded-2xl flex items-center justify-center shadow-sm overflow-hidden">
                      {rawM.photoURL ? <img src={rawM.photoURL} className="w-full h-full object-cover" /> : <User size={24} />}
                    </div>
                    <div className="overflow-hidden">
                      <div className="font-bold text-slate-800 text-base leading-tight truncate max-w-[180px]">{displayName}</div>
                      <div className="flex gap-2 mt-1.5 justify-end">
                        <StatusBadge type="CLUB_ADMIN" label={`${club?.label || 'חוג'}`} />
                      </div>
                    </div>
                  </div>
                  {canRemove && (
                    <button onClick={() => onRemoveClubAdmin(m.uid, m.clubId)} className="p-3 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all">
                      <XCircle size={24} />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
