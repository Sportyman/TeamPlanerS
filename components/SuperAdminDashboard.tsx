import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store';
import { ClubSchedule } from '../types';
import { Shield, UserCheck, Home, Waves, Plus, LayoutGrid } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AdminDashboardShell } from './admin/AdminDashboardShell';
import { ClubCardItem } from './admin/ClubCardItem';
import { DEFAULT_SCHEDULE_DRAFT, ScheduleFieldsForm } from './schedule/ScheduleFieldsForm';
import { fetchGlobalConfig, addLog } from '../services/syncService';
import { markClubDeletedInCloud, saveClubLabelToCloud } from '../services/auth/superAdminService';
import { confirmAction } from '../store/useConfirmStore';

type AdminTab = 'CLUBS' | 'MANAGEMENT';

export const SuperAdminDashboard: React.FC = () => {
  const { user, clubs, addClub, updateClub, removeClub, addNotification } = useAppStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as AdminTab) || 'CLUBS';

  const [newClubName, setNewClubName] = useState('');
  const [newSchedule, setNewSchedule] = useState<ClubSchedule>(DEFAULT_SCHEDULE_DRAFT);

  useEffect(() => {
    addLog('SuperAdmin: Refreshing global configuration on mount', 'SYNC');
    fetchGlobalConfig();
  }, []);

  if (!user || !user.isAdmin) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-red-500">אין גישה</h1>
        <button onClick={() => navigate('/')} className="mt-4 text-brand-600 underline">חזור לדף הבית</button>
      </div>
    );
  }

  const setActiveTab = (tab: AdminTab) => setSearchParams({ tab });

  const handleAddClub = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newClubName.trim();
    if (!trimmed) return;
    const newId = addClub(trimmed, newSchedule);
    setNewClubName('');
    try {
      await saveClubLabelToCloud(newId, trimmed, newSchedule);
      addNotification(`החוג "${trimmed}" נוסף ונשמר בענן בהצלחה`, 'SUCCESS');
    } catch (err) {
      addLog(`Failed saving new club ${newId} to cloud: ${err}`, 'ERROR');
      addNotification(`החוג "${trimmed}" נוסף מקומית אך נכשלה השמירה לענן`, 'WARN');
    }
  };

  const handleSaveEdit = async (id: string, label: string, schedule?: ClubSchedule) => {
    updateClub(id, label, schedule);
    try {
      await saveClubLabelToCloud(id, label, schedule);
      addNotification(`פרטי החוג "${label}" עודכנו בענן בהצלחה`, 'SUCCESS');
    } catch (err) {
      addLog(`Failed updating club ${id} in cloud: ${err}`, 'ERROR');
      addNotification(`שגיאה בשמירת עדכון החוג "${label}" לענן`, 'WARN');
    }
  };

  const handleDeleteClub = async (id: string, label: string) => {
    const ok = await confirmAction({
      title: 'מחיקת חוג',
      message: `האם למחוק את החוג "${label}"? פעולה זו אינה הפיכה.`,
      confirmLabel: 'מחק חוג',
      tone: 'danger',
    });
    if (ok) {
      removeClub(id);
      try {
        await markClubDeletedInCloud(id);
        addNotification(`החוג "${label}" הוסר`, 'INFO');
      } catch (err) {
        addLog(`Failed deleting club ${id} in cloud: ${err}`, 'ERROR');
        addNotification(`שגיאה במחיקת החוג "${label}" מהענן`, 'WARN');
      }
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sky-100 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-gradient-to-b from-slate-800 to-slate-950 border-b-[4px] border-b-black rounded-2xl flex items-center justify-center text-white shadow-md shrink-0">
            <Shield size={28} />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">ניהול מערכת</h1>
            <p className="text-sm text-slate-500 font-medium">חוגים, לוחות זמנים, מיקומים והרשאות צוות</p>
          </div>
        </div>
        <button onClick={() => navigate('/')} className="min-h-[44px] flex items-center justify-center gap-2 px-4 tile-3d text-slate-700 hover:text-brand-700 rounded-xl font-bold text-sm self-start sm:self-auto">
          <Home size={18} /> <span>דף הבית</span>
        </button>
      </div>

      <div className="inline-flex p-1 surface-3d rounded-2xl max-w-md w-full sm:w-auto gap-1">
        <button onClick={() => setActiveTab('CLUBS')} className={`flex-1 sm:flex-initial px-5 min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${activeTab === 'CLUBS' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          <LayoutGrid size={18} /> <span>חוגים</span>
        </button>
        <button onClick={() => setActiveTab('MANAGEMENT')} className={`flex-1 sm:flex-initial px-5 min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${activeTab === 'MANAGEMENT' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          <UserCheck size={18} /> <span>ניהול מנהלים</span>
        </button>
      </div>

      {activeTab === 'CLUBS' ? (
        <div className="surface-3d p-5 md:p-7 rounded-3xl space-y-6">
          <h2 className="font-extrabold text-xl flex items-center gap-2.5 text-slate-900">
            <Waves size={24} className="text-brand-600" />
            <span>חוגי העמותה</span>
          </h2>

          <form onSubmit={handleAddClub} className="bg-sky-50/60 border border-sky-100 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="text-xs font-bold text-slate-700">הוספת חוג חדש (שם, יום ושעה קבועים ומיקום):</div>
            <div className="flex flex-col md:flex-row gap-3">
              <input
                type="text"
                value={newClubName}
                onChange={(e) => setNewClubName(e.target.value)}
                className="flex-1 px-4 py-3 bg-white border border-sky-200 rounded-xl focus:border-brand-500 outline-none font-bold text-sm"
                placeholder="שם החוג החדש (למשל: קייאקים רביעי בוקר)..."
                required
              />
              <button type="submit" className="min-h-[46px] btn-3d-primary text-white px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap">
                <Plus size={18} /> <span>הוסף חוג</span>
              </button>
            </div>
            <ScheduleFieldsForm value={newSchedule} onChange={setNewSchedule} compact />
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clubs.map((club) => (
              <ClubCardItem
                key={club.id}
                club={club}
                onSave={handleSaveEdit}
                onDelete={handleDeleteClub}
              />
            ))}
          </div>
        </div>
      ) : (
        <AdminDashboardShell />
      )}
    </div>
  );
};
