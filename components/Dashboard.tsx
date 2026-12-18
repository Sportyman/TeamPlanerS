import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store';
import { Role, AccessLevel } from '../types';
import { Ship, Users, Calendar, CalendarClock, Clock, Sparkles, ArrowRight, MessageSquare, Waves, Link2, Eye } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { InviteManager } from './invites/InviteManager';
import { PeopleManagementView } from './dashboard/PeopleManagementView';
import { InventoryEditor } from './dashboard/InventoryEditor';
import { MembershipRequests } from './dashboard/MembershipRequests';
import { ClubScheduleView } from './dashboard/ClubScheduleView';
import { ClubWeatherSettingsView } from './dashboard/ClubWeatherSettingsView';
import { WhatsAppDashboardView } from './whatsapp/WhatsAppDashboardView';
import { approveMembership, removeClubMembership } from '../services/profileService';
import { getDefaultBoatDefs, saveClubBoatDefinitions, saveClubDisplaySettings } from '../services/clubEquipmentService';
import { formatScheduleSummary } from '../services/scheduleService';
import { formatWindUnitLabel, getDefaultWeatherConfig } from '../services/weather/weatherDefaults';
import { confirmAction } from '../store/useConfirmStore';

type ViewMode = 'MENU' | 'PEOPLE' | 'INVENTORY' | 'MEMBERSHIPS' | 'INVITES' | 'WHATSAPP' | 'SCHEDULE' | 'WEATHER';

export const Dashboard: React.FC = () => {
  const { people, activeClub, clubs, clubSettings, addNotification } = useAppStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [view, setView] = useState<ViewMode>('MENU');

  useEffect(() => {
    setView((searchParams.get('view') as ViewMode) || 'MENU');
  }, [searchParams]);

  if (!activeClub) return null;
  const currentClub = clubs.find((c) => c.id === activeClub);
  const currentClubLabel = currentClub?.label || '';
  const clubPeople = people.filter((p) => p.clubId === activeClub);
  const rawSettings = clubSettings[activeClub];
  const boatDefs = rawSettings?.boatDefinitions?.length ? rawSettings.boatDefinitions : getDefaultBoatDefs(activeClub, currentClubLabel);

  const handleApprove = async (m: any) => {
    try {
      const accessLevel = m.role === Role.INSTRUCTOR ? AccessLevel.STAFF : AccessLevel.MEMBER;
      await approveMembership(m.id, {
        role: m.role,
        rank: m.rank,
        accessLevel,
        clubSpecificNotes: m.clubSpecificNotes || '',
        ...(typeof m.isSkipper === 'boolean' ? { isSkipper: m.isSkipper } : {}),
        ...(typeof m.preferredBoatType === 'string' && m.preferredBoatType ? { preferredBoatType: m.preferredBoatType } : {}),
        ...(typeof m.medicalNotes === 'string' ? { notes: m.medicalNotes } : {}),
      } as any);
      addNotification(`אושר חבר חדש: ${m.profile?.firstName || m.firstName || m.displayName || m.uid}`, 'SUCCESS', { to: '/app/manage?view=PEOPLE', label: 'למשתתפים' });
      navigate('/app/manage');
    } catch {
      addNotification('שגיאה בתהליך האישור.', 'WARN');
    }
  };

  const handleRemovePerson = async (uid: string) => {
    const ok = await confirmAction({
      title: 'הסרת משתתף מהחוג',
      message: 'להסיר את המשתמש מהחוג? פעולה זו תבטל את חברותו.',
      confirmLabel: 'הסר',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await removeClubMembership(activeClub, uid);
      addNotification('חבר הוסר מהחוג', 'INFO');
    } catch {
      addNotification('שגיאה במחיקה.', 'WARN');
    }
  };

  if (view === 'INVITES') return <div className="max-w-4xl mx-auto py-4"><button onClick={() => navigate('/app/manage')} className="min-h-[44px] flex items-center gap-2 text-slate-600 font-bold mb-4"><ArrowRight size={20} /> חזרה</button><InviteManager /></div>;
  if (view === 'WHATSAPP') return <WhatsAppDashboardView />;
  if (view === 'SCHEDULE' && currentClub) return <ClubScheduleView club={currentClub} onBack={() => navigate('/app/manage')} />;
  if (view === 'WEATHER' && currentClub) return <ClubWeatherSettingsView club={currentClub} onBack={() => navigate('/app/manage')} />;
  if (view === 'MEMBERSHIPS') return <MembershipRequests clubId={activeClub} onApprove={handleApprove} onBack={() => navigate('/app/manage')} />;
  if (view === 'INVENTORY') return (
    <InventoryEditor
      clubId={activeClub}
      definitions={boatDefs}
      onSave={async (defs) => {
        await saveClubBoatDefinitions(activeClub, defs);
        addNotification('הגדרות הציוד נשמרו בהצלחה', 'SUCCESS', { to: '/app?step=2', label: 'לציוד' });
        navigate('/app');
      }}
      onCancel={() => navigate('/app/manage')}
    />
  );
  if (view === 'PEOPLE') return (
    <PeopleManagementView
      activeClub={activeClub}
      people={clubPeople}
      boatDefinitions={boatDefs}
      onBack={() => navigate('/app/manage')}
      onDelete={handleRemovePerson}
      onNotify={addNotification}
    />
  );

  const wc = currentClub?.weatherConfig || getDefaultWeatherConfig(activeClub, currentClubLabel);
  const showAttendanceCount = Boolean(currentClub?.showAttendanceCount);
  const handleToggleAttendanceCount = async () => {
    const next = !showAttendanceCount;
    try {
      await saveClubDisplaySettings(activeClub, next);
      addNotification(next ? 'מספר האימונים יוצג למשתתפים בחוג זה' : 'מספר האימונים הוסתר בחוג זה', 'SUCCESS');
    } catch {
      addNotification('שגיאה בשמירת הגדרת התצוגה', 'WARN');
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-6 space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 text-center tracking-tight">ניהול {currentClubLabel}</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button onClick={() => navigate('/app')} data-tooltip="מעבר למסך האימון: נוכחות, ציוד ולוח שיבוצים" className="sm:col-span-2 btn-3d-primary text-white p-6 rounded-3xl flex items-center justify-center gap-5">
          <Calendar size={32} />
          <div className="text-right">
            <h3 className="font-extrabold text-xl">מעבר לפעילות</h3>
            <p className="text-sm text-sky-100">נוכחות, ציוד ולוח שיבוצים</p>
          </div>
        </button>

        <button onClick={() => navigate('/app/manage?view=PEOPLE')} data-tooltip="צפייה, עריכה והוספה של חניכים, מתנדבים ומדריכים בחוג" className="tile-3d p-6 rounded-3xl flex flex-col items-center gap-3">
          <Users size={28} className="text-brand-700" /><h3 className="font-bold text-slate-900">ניהול משתתפים</h3>
        </button>
        <button onClick={() => navigate('/app/manage?view=INVITES')} data-tooltip="יצירת קישורי הזמנה וניהול צירוף חברים לחוג" className="tile-3d p-6 rounded-3xl flex flex-col items-center gap-3">
          <Sparkles size={28} className="text-brand-600" /><h3 className="font-bold text-slate-900">לינקים וצירוף</h3>
        </button>
        <button onClick={() => navigate('/app/manage?view=MEMBERSHIPS')} data-tooltip="בדיקה ואישור בקשות הצטרפות ממתינות לחוג" className="tile-3d p-6 rounded-3xl flex flex-col items-center gap-3">
          <Clock size={28} className="text-emerald-600" /><h3 className="font-bold text-slate-900">בקשות הצטרפות</h3>
        </button>
        <button onClick={() => navigate('/app/manage?view=INVENTORY')} data-tooltip="הגדרת סוגי כלי השיט, הקיבולת ומאפייני הציוד בחוג" className="tile-3d p-6 rounded-3xl flex flex-col items-center gap-3">
          <Ship size={28} className="text-orange-600" /><h3 className="font-bold text-slate-900">ניהול ציוד</h3>
        </button>

        <button onClick={() => navigate('/app/manage?view=SCHEDULE')} data-tooltip="הגדרת יום, שעה ומיקום קבוע לפעילות החוג" className="sm:col-span-2 tile-3d p-5 rounded-3xl flex items-center gap-4 text-right">
          <CalendarClock size={26} className="text-brand-600 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900">לו״ז ומיקום קבוע</h3>
            <p className="text-xs text-slate-500 truncate">{formatScheduleSummary(currentClub?.defaultSchedule)}</p>
          </div>
        </button>

        <button onClick={() => navigate('/app/manage?view=WEATHER')} data-tooltip="קביעת ספי רוח וגלים והתרעות תחזית ים לפעילות" className="sm:col-span-2 tile-3d p-5 rounded-3xl flex items-center gap-4 text-right">
          <Waves size={26} className="text-sky-600 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900">ניטור ים, רוח וגלים</h3>
            <p className="text-xs text-slate-500 tabular-nums">
              {wc.enabled ? `פעיל · סף ${wc.maxWaveCm} ס״מ גלים · ${wc.maxWindSpeed} ${formatWindUnitLabel(wc.windUnit)} רוח` : 'מושבת כרגע — לחץ להפעלה'}
            </p>
          </div>
        </button>

        <button onClick={() => navigate('/app/whatsapp/pairing')} data-tooltip="חיבור או ניתוק קבוצת הוואטסאפ של החוג לזיהוי סקרים" className="sm:col-span-2 tile-3d p-5 rounded-3xl flex items-center gap-4 text-right">
          <Link2 size={26} className="text-brand-600 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900">שיוך חוג לקבוצת וואטסאפ</h3>
            <p className="text-xs text-slate-500">חיבור וניתוק קבוצת הוואטסאפ של החוג</p>
          </div>
        </button>

        <button onClick={() => navigate('/app/manage?view=WHATSAPP')} data-tooltip="ניהול סקרים, שיוך מצביעים מהוואטסאפ והגדרות מילות מפתח" className="sm:col-span-2 tile-3d p-5 rounded-3xl flex items-center gap-4 text-right">
          <MessageSquare size={26} className="text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900">ניהול וואטסאפ ומיפוי</h3>
            <p className="text-xs text-slate-500">סיכום הצבעות, שיוך תמונות פרופיל והגדרות קבוצה</p>
          </div>
        </button>

        <button type="button" onClick={handleToggleAttendanceCount} data-tooltip="הפעלה או הסתרה של מספר האימונים ליד שם כל משתתף" aria-pressed={showAttendanceCount} className="sm:col-span-2 tile-3d p-5 rounded-3xl flex items-center justify-between gap-4 text-right">
          <div className="flex items-center gap-4 min-w-0">
            <Eye size={24} className="text-slate-600 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900">הצג מספר אימונים לכל משתתף</h3>
              <p className="text-xs text-slate-500">מוסתר כברירת מחדל — הפעל אם ברצונך להציג מונה אימונים בכרטיסי המשתתפים</p>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-xl text-xs font-extrabold shrink-0 ${showAttendanceCount ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
            {showAttendanceCount ? 'מוצג' : 'מוסתר'}
          </span>
        </button>
      </div>
    </div>
  );
};
