import React, { useState } from 'react';
import { UserSelector } from './UserSelector';
import { AdminTable } from './AdminTable';
import { RoleAssignmentModal, RoleAssignmentPayload } from './RoleAssignmentModal';
import { CleanResetPanel } from './CleanResetPanel';
import { useAdminActions } from '../../hooks/admin/useAdminActions';
import { usePermissions } from '../../hooks/usePermissions';
import { addLog } from '../../services/syncService';
import { Sparkles, ShieldCheck, AlertCircle } from 'lucide-react';
import { AccessLevel } from '../../types';
import { confirmAction } from '../../store/useConfirmStore';

export const AdminDashboardShell: React.FC = () => {
  const [selectedUser, setSelectedUser] = useState<{ uid?: string; email: string; name?: string } | null>(null);
  const { assignHierarchicalGrant, revokeGrantAction, updateClubLevel, demoteSuper, isProcessing, error, setError } = useAdminActions();
  const { isSuperAdmin, isOwner } = usePermissions();

  const handlePromotion = async (data: RoleAssignmentPayload) => {
    if (!selectedUser) return;
    addLog(`Initiating 6-tier grant for ${selectedUser.email} (tier=${data.tier})`, 'INFO');
    const success = await assignHierarchicalGrant(selectedUser, data);
    if (success) {
      setSelectedUser(null);
    }
  };

  const handleRemoveSuper = async (email: string) => {
    const ok = await confirmAction({
      title: 'הסרת הרשאת ניהול',
      message: `האם אתה בטוח שברצונך להסיר את הרשאת הניהול של ${email}?`,
      confirmLabel: 'הסר',
      tone: 'danger',
    });
    if (ok) {
      addLog(`User ${email} removal requested from Super Admin`, 'WARN');
      await demoteSuper(email);
    }
  };

  const handleRemoveClubAdmin = async (uid: string, clubId: string) => {
    const ok = await confirmAction({
      title: 'ביטול הרשאת ניהול בחוג',
      message: 'האם לבטל את הרשאות הניהול של משתמש זה בחוג? המשתמש יישאר חבר רגיל.',
      confirmLabel: 'בטל ניהול',
      tone: 'danger',
    });
    if (ok) {
      addLog(`Removing club admin access for ${uid} in ${clubId}`, 'WARN');
      await updateClubLevel(clubId, uid, AccessLevel.MEMBER);
    }
  };

  const handleRevokeGrant = async (grantId: string) => {
    const ok = await confirmAction({
      title: 'ביטול האצלת הרשאה',
      message: 'האם לבטל האצלת הרשאה זו?',
      confirmLabel: 'בטל האצלה',
      tone: 'danger',
    });
    if (ok) {
      await revokeGrantAction(grantId);
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <section className="bg-slate-900 text-white p-10 rounded-[3rem] shadow-2xl relative overflow-visible">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />
        <div className="relative z-10 space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-brand-500 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-500/20">
              <Sparkles className="text-white" size={32} />
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tight">מינוי בעלי תפקידים</h2>
              <p className="text-slate-400 font-medium">חפש משתמש קיים או הזן אימייל למינוי מדורג או האצלה זמנית</p>
            </div>
          </div>

          <UserSelector onSelect={setSelectedUser} />
        </div>
      </section>

      {error && (
        <div className="bg-red-50 border-2 border-red-100 p-6 rounded-3xl flex items-start gap-4 animate-in shake duration-300">
          <AlertCircle className="text-red-500 shrink-0" size={24} />
          <div className="text-red-800">
            <p className="font-black mb-1">שגיאה בביצוע הפעולה</p>
            <p className="text-sm">{error}</p>
            <button onClick={() => setError(null)} className="mt-2 text-xs font-bold underline">סגור הודעה</button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center gap-2 px-4">
          <ShieldCheck className="text-brand-600" size={20} />
          <h3 className="font-black text-slate-800 uppercase tracking-widest text-sm">בעלי הרשאות נוכחיים</h3>
        </div>
        <AdminTable
          onRemoveSuper={handleRemoveSuper}
          onRemoveClubAdmin={handleRemoveClubAdmin}
          onRevokeGrant={handleRevokeGrant}
        />
      </div>

      {(isSuperAdmin || isOwner) && <CleanResetPanel />}

      {selectedUser && (
        <RoleAssignmentModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onConfirm={handlePromotion}
          isProcessing={isProcessing}
        />
      )}
    </div>
  );
};
