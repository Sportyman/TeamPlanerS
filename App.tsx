import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from './store';
import { Login } from './components/Login';
import { LandingPage } from './components/LandingPage';
import { AuthGuard } from './components/auth/AuthGuard';

const Dashboard = lazy(() => import('./components/Dashboard').then((m) => ({ default: m.Dashboard })));
const SessionManager = lazy(() => import('./components/SessionManager').then((m) => ({ default: m.SessionManager })));
const WhatsAppDashboardView = lazy(() => import('./components/whatsapp/WhatsAppDashboardView').then((m) => ({ default: m.WhatsAppDashboardView })));
const WhatsAppGroupPairingPage = lazy(() => import('./pages/WhatsAppGroupPairingPage').then((m) => ({ default: m.WhatsAppGroupPairingPage })));
const SuperAdminDashboard = lazy(() => import('./components/SuperAdminDashboard').then((m) => ({ default: m.SuperAdminDashboard })));
const PublicPairingView = lazy(() => import('./components/PublicPairingView').then((m) => ({ default: m.PublicPairingView })));
const ProfileSetup = lazy(() => import('./components/profile/ProfileSetup').then((m) => ({ default: m.ProfileSetup })));
const RegistrationStatus = lazy(() => import('./components/profile/RegistrationStatus').then((m) => ({ default: m.RegistrationStatus })));
const InviteLanding = lazy(() => import('./components/invites/InviteLanding').then((m) => ({ default: m.InviteLanding })));
const TempScreenAtlasPage = lazy(() => import('./pages/TempScreenAtlasPage').then((m) => ({ default: m.TempScreenAtlasPage }))); // TEMP_ATLAS_REMOVE
import { MainLayout } from './components/layout/MainLayout';
import { LoadingScreen } from './components/layout/LoadingScreen';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { SeaSplitLockScreen } from './components/splash/SeaSplitLockScreen';
import { useSeaSplitLock } from './hooks/useSeaSplitLock';
import { AccessLevel } from './types';
import { addLog, subscribeToClubData } from './services/syncService';
import { clearProfileMemCache } from './services/membershipHydration';
import { clearManagedSubscriptions } from './services/clubSubscriptionManager';
import { APP_OWNER_EMAIL } from './services/auth/userResourceLoader';
import { installGlobalErrorListeners } from './services/logging/systemLogger';
import { APP_VERSION } from './config/version';
import { subscribeToClubBoatDefinitions } from './services/clubEquipmentService';
import { useSessionCloudSync } from './hooks/useSessionCloudSync';
import { resetClubSessionSyncBlocks } from './services/sessionCloudSync';
import { auth } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';

const AppContent: React.FC<{ children: React.ReactNode; skipClubLoading?: boolean }> = ({
  children,
  skipClubLoading = false,
}) => {
  const { user, activeClub, isInitialLoading, authInitialized, isLoadingResources } = useAppStore();

  const syncEnabled = Boolean(user && activeClub && authInitialized && !isLoadingResources && !skipClubLoading);
  useSessionCloudSync(activeClub, user?.uid, syncEnabled);

  useEffect(() => {
    let unsubData: (() => void) | undefined;
    let unsubBoats: (() => void) | undefined;
    if (user && activeClub && authInitialized && !isLoadingResources) {
      const clubLabel = useAppStore.getState().clubs.find((c) => c.id === activeClub)?.label || '';
      unsubData = subscribeToClubData(activeClub);
      unsubBoats = subscribeToClubBoatDefinitions(activeClub, clubLabel);
    }
    return () => {
      if (unsubData) unsubData();
      if (unsubBoats) unsubBoats();
    };
  }, [user?.uid, activeClub, authInitialized, isLoadingResources]);

  if (!skipClubLoading && activeClub && isInitialLoading) {
    return <MainLayout><LoadingScreen message="טוען נתוני פעילות..." /></MainLayout>;
  }

  return <MainLayout>{children}</MainLayout>;
};

const App: React.FC = () => {
  const { loadUserResources, setAuthInitialized } = useAppStore();
  const startupLoggedRef = useRef(false);
  const wasSignedInRef = useRef(false);
  const { showSplash, resetSignal, unlock, lockNow } = useSeaSplitLock();

  useEffect(() => {
    installGlobalErrorListeners();
    if (!startupLoggedRef.current) {
      startupLoggedRef.current = true;
      addLog(`System starting v${APP_VERSION}`, 'INFO', { route: window.location.hash || '#/' });
    }
    const onHashChange = () => addLog(`Route -> ${window.location.hash || '#/'}`, 'NAV');
    window.addEventListener('hashchange', onHashChange);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        if (!firebaseUser.emailVerified || !firebaseUser.email) {
          addLog('Unverified auth session rejected', 'WARN');
          await signOut(auth).catch(() => {});
          useAppStore.setState({
            user: null,
            userProfile: null,
            memberships: [],
            accessGrants: [],
            people: [],
            invites: [],
            superAdmins: [],
            protectedAdmins: [],
            permissions: [],
            snapshots: {},
            activeClub: null,
            authError: 'יש להתחבר באמצעות חשבון Google מאומת.',
            isLoadingResources: false,
          });
          clearProfileMemCache();
          clearManagedSubscriptions();
          setAuthInitialized(true);
          return;
        }
        wasSignedInRef.current = true;
        const state = useAppStore.getState();
        const email = firebaseUser.email.toLowerCase().trim();
        const isOwner = email === APP_OWNER_EMAIL || state.protectedAdmins.some((a) => a.toLowerCase() === email);
        const isSuperAdmin = isOwner || state.superAdmins.some((a) => a.toLowerCase() === email);

        useAppStore.setState({
          user: { uid: firebaseUser.uid, email, isAdmin: isSuperAdmin, isOwner, photoURL: firebaseUser.photoURL || undefined },
          isLoadingResources: true,
        });
        setAuthInitialized(true);
        addLog('Auth state: signed-in user detected', 'SYNC', { emailVerified: firebaseUser.emailVerified });
        await loadUserResources(firebaseUser.uid);
      } else {
        if (wasSignedInRef.current) {
          wasSignedInRef.current = false;
          lockNow();
        }
        clearProfileMemCache();
        clearManagedSubscriptions();
        resetClubSessionSyncBlocks();
        useAppStore.setState({
          user: null, userProfile: null, memberships: [], accessGrants: [], people: [], invites: [],
          superAdmins: [], protectedAdmins: [], permissions: [], snapshots: {}, isLoadingResources: false,
        });
        setAuthInitialized(true);
        addLog('Auth state: no active user', 'SYNC');
      }
    });

    return () => { unsubscribe(); window.removeEventListener('hashchange', onHashChange); };
  }, []);

  return (
    <Router>
      <Suspense fallback={<LoadingScreen message="טוען מסך..." />}>
        <Routes>
          <Route path="/" element={<LandingPage onLockSplash={lockNow} />} />
          <Route path="/login" element={<Login />} />
          <Route path="/join/:token" element={<InviteLanding />} />
          <Route path="/share/:shareId" element={<PublicPairingView />} />
          <Route path="/share" element={<PublicPairingView />} />
          <Route path="/registration-status" element={<AuthGuard requireProfile={false} requiredLevel={AccessLevel.NONE}><RegistrationStatus /></AuthGuard>} />
          <Route path="/profile-setup" element={<AuthGuard requireProfile={false} requiredLevel={AccessLevel.NONE}><ProfileSetup /></AuthGuard>} />
          <Route path="/super-admin" element={<AuthGuard requiredLevel={AccessLevel.SUPER_ADMIN}><AppContent skipClubLoading><SuperAdminDashboard /></AppContent></AuthGuard>} />
          <Route path="/app" element={<AuthGuard requiredLevel={AccessLevel.STAFF}><AppContent><SessionManager /></AppContent></AuthGuard>} />
          <Route path="/app/whatsapp" element={<AuthGuard requiredLevel={AccessLevel.STAFF}><AppContent><WhatsAppDashboardView /></AppContent></AuthGuard>} />
          <Route path="/app/whatsapp/pairing" element={<AuthGuard requiredLevel={AccessLevel.STAFF}><AppContent><WhatsAppGroupPairingPage /></AppContent></AuthGuard>} />
          <Route path="/app/manage" element={<AuthGuard requiredLevel={AccessLevel.CLUB_ADMIN}><AppContent><Dashboard /></AppContent></AuthGuard>} />
          <Route path="/app/temp-atlas" element={<AuthGuard requiredLevel={AccessLevel.STAFF}><AppContent skipClubLoading><TempScreenAtlasPage /></AppContent></AuthGuard>} /> {/* TEMP_ATLAS_REMOVE */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
      {showSplash && (
        <SeaSplitLockScreen
          resetSignal={resetSignal}
          onUnlock={() => {
            unlock();
            if (!useAppStore.getState().user && window.location.hash !== '#/login') {
              window.location.hash = '#/login';
            }
          }}
        />
      )}
      <ConfirmDialog />
      <OfflineIndicator />
    </Router>
  );
};
export default App;
