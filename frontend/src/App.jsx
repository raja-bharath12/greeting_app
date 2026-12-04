import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import NotificationCenter from './components/Notifications/RepliesInboxModal';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { GreetingDraftProvider } from './contexts/GreetingDraftContext';
import { NotificationProvider } from './contexts/NotificationContext';

const HomePage = lazy(() => import('./pages/Home/HomePage'));
const OccasionsPage = lazy(() => import('./pages/Occasions/OccasionsPage'));
const ThemesPage = lazy(() => import('./pages/Themes/ThemesPage'));
const CustomizePage = lazy(() => import('./pages/Customize/CustomizePage'));
const PreviewPage = lazy(() => import('./pages/Preview/PreviewPage'));
const MyGreetingsPage = lazy(() => import('./pages/MyGreetings/MyGreetingsPage'));
const WatchGreetingPage = lazy(() => import('./pages/WatchGreeting/WatchGreetingPage'));
const AuthPage = lazy(() => import('./pages/Auth/AuthPage'));
const AccountPage = lazy(() => import('./pages/Account/AccountPage'));
const AdminPage = lazy(() => import('./pages/Admin/AdminPage'));
const RemindersPage = lazy(() => import('./pages/Reminders/RemindersPage'));

function RouteLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
    </div>
  );
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading && !user) {
    return <RouteLoader />;
  }
  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }
  return children;
}

function AppShell() {
  const location = useLocation();
  const isRecipientView = location.pathname.startsWith('/g/');
  const isAuthView = location.pathname === '/auth';

  return (
    <div className="flex min-h-[100dvh] w-full flex-col">
      {!isRecipientView && <Navbar />}
      <main className="flex-1">
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/g/:slug" element={<WatchGreetingPage />} />

            <Route path="/occasions" element={<RequireAuth><OccasionsPage /></RequireAuth>} />
            <Route path="/themes" element={<RequireAuth><ThemesPage /></RequireAuth>} />
            <Route path="/customize" element={<RequireAuth><CustomizePage /></RequireAuth>} />
            <Route path="/preview" element={<RequireAuth><PreviewPage /></RequireAuth>} />
            <Route path="/my-greetings" element={<RequireAuth><MyGreetingsPage /></RequireAuth>} />
            <Route path="/reminders" element={<RequireAuth><RemindersPage /></RequireAuth>} />
            <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
            <Route path="/admin" element={<RequireAuth><AdminPage /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      {!isRecipientView && !isAuthView && <Footer />}
      <NotificationCenter />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <GreetingDraftProvider>
          <BrowserRouter>
            <NotificationProvider>
              <AppShell />
            </NotificationProvider>
          </BrowserRouter>
        </GreetingDraftProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
