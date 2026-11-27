import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAppStore } from '../../store';
import { Notification, NotificationAction } from '../../store/slices/createNotificationSlice';
import { usePermissions } from '../../hooks/usePermissions';
import { confirmAction } from '../../store/useConfirmStore';
import { LogOut, Menu, X, LayoutGrid, Calendar, Shield, Sparkles, Home, ChevronLeft, Cloud, RefreshCw, Bell, User, Clock, MessageSquare, Link2 } from 'lucide-react';
import { db } from '../../firebase';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { ensureAdminMembership, forceFullSync } from '../../services/syncService';

const resolveNotificationTarget = (n: Notification): NotificationAction | null => {
  if (n.action?.to) return n.action;
  const msg = n.message || '';
  if (/סקר|הצבע|וואטסאפ/.test(msg)) return { to: '/app/whatsapp', label: 'עבור לסקרים' };
  if (/נוכחות/.test(msg)) return { to: '/app?step=1', label: 'למסך נוכחות' };
  if (/קבוצ|שיוך/.test(msg)) return { to: '/app/whatsapp/pairing', label: 'לשיוך קבוצה' };
  if (/ציוד|סיר/.test(msg)) return { to: '/app/manage?view=INVENTORY', label: 'לניהול ציוד' };
  if (/תואר|חבר|משתתף/.test(msg)) return { to: '/app/manage?view=PEOPLE', label: 'לניהול משתתפים' };
  return null;
};

const NavLink: React.FC<{ to: string; icon: React.ReactNode; text: string; onClick?: () => void }> = ({ to, icon, text, onClick }) => {
  const location = useLocation();
  const isActive = location.pathname + location.search === to;
  return (
    <Link to={to} onClick={onClick} className={`min-h-[44px] px-4 py-3 rounded-xl font-bold text-sm flex items-center gap-3 transition-colors ${isActive ? 'text-brand-700 bg-sky-50' : 'text-slate-600 hover:text-brand-700 hover:bg-slate-50'}`}>
      <div className={isActive ? 'text-brand-600' : 'text-slate-400'}>{icon}</div>
      <span>{text}</span>
      {isActive && <ChevronLeft size={14} className="mr-auto" />}
    </Link>
  );
};

export const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { logout, activeClub, clubs, syncStatus, user, userProfile, addNotification, clearUnread, notifications, unreadCount } = useAppStore();
  const { isSuperAdmin, isClubAdmin } = usePermissions();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const initialLoadRef = useRef(true);
  const mountedAtRef = useRef<number>(Date.now());

  useEffect(() => { setIsMenuOpen(false); setIsNotifOpen(false); }, [location]);

  useEffect(() => {
    if (user && user.isAdmin && activeClub) {
      ensureAdminMembership(activeClub, user);
    }
  }, [user, activeClub]);

  useEffect(() => {
    if (!activeClub || !user) return;
    const q = query(collection(db, 'notifications'), where('clubId', '==', activeClub), orderBy('timestamp', 'desc'), limit(15));
    const unsubscribe = onSnapshot(q, (snap) => {
      if (initialLoadRef.current) { initialLoadRef.current = false; return; }
      snap.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const data = change.doc.data();
          const tsMs = data.timestamp ? Date.parse(String(data.timestamp)) : 0;
          if (tsMs && tsMs < mountedAtRef.current - 5000) return;
          addNotification(data.message, data.type, data.action, { dedupeKey: `fs:${change.doc.id}` });
        }
      });
    });
    return () => unsubscribe();
  }, [activeClub, user]);

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'התנתקות מהמערכת',
      message: 'האם להתנתק מחשבון המשתמש במכשיר זה?',
      confirmLabel: 'התנתק',
      tone: 'danger',
    });
    if (ok) {
      await logout();
      navigate('/');
    }
  };

  const handleManualSync = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await forceFullSync(user?.uid, activeClub);
    } finally {
      setIsRefreshing(false);
    }
  };

  const currentClub = clubs.find((c) => c.id === activeClub);
  const firstName = userProfile?.firstName || (user?.email?.split('@')[0] || 'משתמש');

  return (
    <div className="min-h-screen bg-[#F7FAFC] flex flex-col">
      {isMenuOpen && <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50" onClick={() => setIsMenuOpen(false)} />}
      <aside className={`fixed top-0 right-0 h-full w-72 max-w-[85vw] bg-white shadow-2xl z-[60] transform transition-transform duration-300 ease-in-out flex flex-col ${isMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-4 border-b border-slate-100 bg-[#F4F8FC] flex items-center gap-3">
          <button onClick={() => setIsMenuOpen(false)} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 rounded-xl hover:bg-white shrink-0" aria-label="סגור תפריט"><X size={22} /></button>
          <div className="font-extrabold text-slate-900 leading-tight truncate"><div className="text-sm">אתגרים</div><div className="text-xs text-slate-500 truncate">{currentClub?.label}</div></div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <NavLink to="/app" icon={<Calendar size={18} />} text="ניהול אימון" />
          <NavLink to="/app/whatsapp" icon={<MessageSquare size={18} />} text="ניהול וואטסאפ" />
          <NavLink to="/app/whatsapp/pairing" icon={<Link2 size={18} />} text="שיוך קבוצת וואטסאפ" />
          {isClubAdmin && <><NavLink to="/app/manage" icon={<LayoutGrid size={18} />} text="ניהול חוג" /><NavLink to="/app/manage?view=INVITES" icon={<Sparkles size={18} />} text="לינקים וצירוף" /></>}
          {isSuperAdmin && <><div className="h-px bg-slate-100 my-3" /><NavLink to="/super-admin" icon={<Shield size={18} />} text="ניהול מערכת" /></>}
        </div>
        <div className="p-3 border-t border-slate-100 bg-slate-50 space-y-1">
          <button onClick={() => navigate('/')} className="w-full min-h-[44px] flex items-center gap-3 px-4 text-slate-700 hover:text-brand-700 font-bold text-sm rounded-xl"><Home size={18} /><span>מסך החוגים</span></button>
          <button onClick={handleLogout} className="w-full min-h-[44px] flex items-center gap-3 px-4 text-red-600 hover:bg-red-50 font-bold text-sm rounded-xl"><LogOut size={18} /><span>התנתקות</span></button>
        </div>
      </aside>

      <nav className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40 safe-area-top">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="relative flex justify-between h-14 items-center gap-2">
            <div className="flex items-center gap-1">
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 transition-colors" aria-label="תפריט"><Menu size={24} /></button>
              <div className="relative">
                <button onClick={() => { setIsNotifOpen(!isNotifOpen); clearUnread(); }} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-brand-700 hover:bg-slate-100 transition-colors relative" aria-label="התראות">
                  <Bell size={21} />
                  {unreadCount > 0 && <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />}
                </button>
                {isNotifOpen && (
                  <>
                    <div className="fixed inset-0 z-[65]" onClick={() => setIsNotifOpen(false)} aria-hidden="true" />
                    <div className="absolute top-full right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-[70]">
                      <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center"><span className="text-xs font-extrabold text-slate-600">התראות</span><button onClick={() => setIsNotifOpen(false)} className="p-1" aria-label="סגור התראות"><X size={16} className="text-slate-400" /></button></div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length === 0 ? <div className="p-8 text-center text-slate-400 text-xs">אין התראות חדשות</div> : notifications.map((n) => {
                          const target = resolveNotificationTarget(n);
                          return target ? (
                            <button key={n.id} type="button" onClick={() => { setIsNotifOpen(false); navigate(target.to); }} className="w-full text-right p-3.5 hover:bg-sky-50 transition-colors block">
                              <p className="text-sm font-bold text-slate-800 leading-tight">{n.message}</p>
                              <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] font-bold">
                                <span className="flex items-center gap-1 text-slate-400 font-medium"><Clock size={10} /> {new Date(n.timestamp).toLocaleTimeString('he-IL')}</span>
                                <span className="text-brand-600 flex items-center gap-0.5">{target.label || 'פתח'} <ChevronLeft size={12} /></span>
                              </div>
                            </button>
                          ) : (
                            <div key={n.id} className="p-3.5">
                              <p className="text-sm font-bold text-slate-700 leading-tight">{n.message}</p>
                              <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400 font-medium"><Clock size={10} /> {new Date(n.timestamp).toLocaleTimeString('he-IL')}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
              <button onClick={() => navigate('/')} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-brand-700 hover:bg-slate-100 transition-colors" title="מסך החוגים" aria-label="מסך החוגים"><Home size={20} /></button>
            </div>

            <button
              type="button"
              onClick={handleManualSync}
              disabled={isRefreshing}
              title="רענן וסנכרן נתונים מחדש"
              className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors whitespace-nowrap"
            >
              {isRefreshing || syncStatus === 'SYNCING' ? <RefreshCw size={14} className="animate-spin text-brand-600" /> : <Cloud size={14} className="text-emerald-600" />}
              <span className="hidden sm:inline">{isRefreshing ? 'מסנכרן...' : 'סנכרן נתונים'}</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <div className="text-left hidden sm:block"><div className="text-[10px] text-slate-400 font-bold leading-none">שלום,</div><div className="text-xs font-extrabold text-slate-800 leading-tight truncate max-w-[100px]">{firstName}</div></div>
              {user?.photoURL ? <img src={user.photoURL} alt={firstName} className="w-8 h-8 rounded-full border border-slate-200" /> : <div className="w-8 h-8 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center border border-slate-200"><User size={16} /></div>}
            </div>
          </div>
        </div>
      </nav>
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-7">{children}</main>
    </div>
  );
};
