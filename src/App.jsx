import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, useLocation, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
const PageNotFound = lazy(() => import('./lib/PageNotFound'));
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { LanguageProvider } from '@/lib/i18n/LanguagesContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import RoleGuard from '@/components/security/RoleGuard';
import { ROLE_HOME } from '@/lib/roleHome';
import useBadgeSpacing from '@/lib/useBadgeSpacing';

// The public brand site (home, pricing, FAQ) lives separately at elite-cic.com.
const SITE_URL = 'https://elite-cic.com';
const ExternalRedirect = ({ to }) => { window.location.replace(to); return null; };
// Add page imports here — code-split for bundle optimization
const PlayerProfile = lazy(() => import('./pages/PlayerProfile'));
const AdminHub = lazy(() => import('./pages/AdminHub'));
const TransferPortal = lazy(() => import('./pages/TransferPortal'));
const ClubRegistration = lazy(() => import('./pages/ClubRegistration'));
const ScoutingArena = lazy(() => import('./pages/ScoutingArena'));
const OnboardingFlow = lazy(() => import('./pages/OnboardingFlow'));
const CoachWorkspace = lazy(() => import('./pages/CoachWorkspace'));
const CoachRoster = lazy(() => import('./pages/CoachRoster'));
const DirectorDashboard = lazy(() => import('./pages/DirectorDashboard'));
const SignContract = lazy(() => import('./pages/SignContract'));
const GuardianPortal = lazy(() => import('./pages/GuardianPortal'));
const ScheduleStudio = lazy(() => import('./pages/ScheduleStudio'));
const BridgeStudio = lazy(() => import('./pages/BridgeStudio'));
const LeagueStudio = lazy(() => import('./pages/LeagueStudio'));
const ReportStudio = lazy(() => import('./components/reports/ReportStudio'));

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <div className="overflow-x-hidden">
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div></div>}>
      <Routes location={location}>
      <Route path="/" element={<RoleHome />} />
      <Route path="/player-profile" element={<RoleGuard roles={['admin', 'player']}><PlayerProfile /></RoleGuard>} />
      {/* רישום שחקן חדש: פתוח לכל משתמש מחובר, גם לי שעוד לא קיבל תפקיד. אורח עובר קודם למסך הכניסה. */}
      <Route path="/register-player" element={<RoleGuard roles={['user', 'player', 'parent', 'admin', 'director', 'coach', 'club_scout']}><PlayerProfile registerOnly /></RoleGuard>} />
      <Route path="/admin" element={<RoleGuard roles={['admin']}><AdminHub /></RoleGuard>} />
      <Route path="/transfer-portal" element={<TransferPortal />} />
      <Route path="/pricing" element={<ExternalRedirect to={`${SITE_URL}/pricing`} />} />
      <Route path="/faq" element={<ExternalRedirect to={`${SITE_URL}/faq`} />} />
      <Route path="/club-registration" element={<RoleGuard roles={['user','club_scout','director','coach','player','parent','admin']}><ClubRegistration /></RoleGuard>} />
      <Route path="/scouting" element={<RoleGuard roles={['admin', 'director', 'club_scout']}><ScoutingArena /></RoleGuard>} />
      <Route path="/onboarding" element={<OnboardingFlow />} />
      <Route path="/coach/*" element={<RoleGuard roles={['admin', 'coach', 'director']}><CoachWorkspace /></RoleGuard>} />
      <Route path="/coach-roster" element={<RoleGuard roles={['admin', 'coach', 'director']}><CoachRoster /></RoleGuard>} />
      <Route path="/director/*" element={<RoleGuard roles={['admin', 'director']}><DirectorDashboard /></RoleGuard>} />
      <Route path="/sign-contract" element={<SignContract />} />
      <Route path="/guardian-portal" element={<RoleGuard roles={['admin', 'parent', 'user']}><GuardianPortal /></RoleGuard>} />
      <Route path="/qa-engine" element={<Navigate to="/admin?tab=qa" replace />} />
      <Route path="/super-admin" element={<Navigate to="/admin?tab=onboarding" replace />} />
      <Route path="/schedule" element={<RoleGuard roles={['admin', 'director', 'coach']}><ScheduleStudio /></RoleGuard>} />
      <Route path="/bridge" element={<RoleGuard roles={['admin', 'director']}><BridgeStudio /></RoleGuard>} />
      <Route path="/owner" element={<Navigate to="/admin?tab=overview" replace />} />
      <Route path="/league" element={<RoleGuard roles={['admin', 'director', 'coach']}><LeagueStudio /></RoleGuard>} />
      <Route path="/reports" element={<RoleGuard roles={['admin', 'director', 'coach']}><ReportStudio /></RoleGuard>} />
      <Route path="*" element={<PageNotFound />} />
        </Routes>
      </Suspense>
    </div>
  );
};


// כניסה לכתובת הראשית: משתמש מחובר עובר ישר למסך של התפקיד שלו, ושאר המשתמשים לפורטל הכניסה.
function RoleHome() {
  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  if (!authChecked || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-surface">
        <div className="w-8 h-8 border-4 border-white/10 border-t-elite-gold rounded-full animate-spin" />
      </div>
    );
  }
  const target = isAuthenticated && user && ROLE_HOME[user.role] ? ROLE_HOME[user.role] : '/transfer-portal';
  return <Navigate to={target} replace />;
}

function App() {
  useBadgeSpacing();

  return (
    <AuthProvider>
      <LanguageProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </LanguageProvider>
    </AuthProvider>
  )
}

export default App