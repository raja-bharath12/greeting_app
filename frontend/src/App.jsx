import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import NotificationCenter from './components/Notifications/RepliesInboxModal';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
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
const MessageLinksPage = lazy(() => import('./pages/MessageLinks/MessageLinksPage'));
const PublicMessageWallPage = lazy(() => import('./pages/MessageLinks/PublicMessageWallPage'));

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

function RequireAdmin({ children }) {
  const { user, loading } = useAuth();

  if (loading && !user) {
    return <RouteLoader />;
  }
  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }
  return children;
}

function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const prevRef = useRef({ key: location.key, pathname: location.pathname });
  const positionsRef = useRef(null);
  const restoringRef = useRef(false);

  if (positionsRef.current === null) {
    try {
      positionsRef.current = JSON.parse(sessionStorage.getItem('wishora_scroll_map') || '{}');
    } catch {
      positionsRef.current = {};
    }
  }

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    const saveCurrent = () => {
      if (restoringRef.current) return;
      positionsRef.current[prevRef.current.key || location.key] = window.scrollY;
      try {
        const entries = Object.entries(positionsRef.current).slice(-40);
        positionsRef.current = Object.fromEntries(entries);
        sessionStorage.setItem('wishora_scroll_map', JSON.stringify(positionsRef.current));
      } catch {
        // Ignore quota errors
      }
    };

    window.addEventListener('scroll', saveCurrent, { passive: true });
    return () => window.removeEventListener('scroll', saveCurrent);
  }, [location.key]);

  useEffect(() => {
    const prev = prevRef.current;
    const samePathname = prev.pathname === location.pathname;
    prevRef.current = { key: location.key, pathname: location.pathname };

    // When only search params change on the same page (e.g., ?step= in /customize), let page handle step scroll.
    if (samePathname) {
      return undefined;
    }

    if (navigationType === 'POP') {
      const targetY = positionsRef.current[location.key] ?? 0;
      if (targetY <= 0) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        return undefined;
      }

      restoringRef.current = true;
      let attempts = 0;
      let timer = null;

      const tryRestore = () => {
        attempts += 1;
        window.scrollTo({ top: targetY, behavior: 'auto' });
        const canReach = document.documentElement.scrollHeight >= targetY + window.innerHeight * 0.35;
        if (canReach || attempts >= 12) {
          setTimeout(() => {
            restoringRef.current = false;
          }, 80);
          return;
        }
        timer = setTimeout(() => requestAnimationFrame(tryRestore), 50);
      };

      requestAnimationFrame(tryRestore);
      return () => {
        if (timer) clearTimeout(timer);
        restoringRef.current = false;
      };
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [location.key, location.pathname, navigationType]);

  return null;
}

function AppShell() {
  const location = useLocation();
  const isRecipientView = location.pathname.startsWith('/g/') || location.pathname.startsWith('/m/');
  const isAuthView = location.pathname === '/auth';
  const isCustomizeView = location.pathname === '/customize';

  return (
    <ErrorBoundary>
      <div className="flex min-h-[100dvh] w-full flex-col">
        {!isRecipientView && <Navbar />}
        <main className="flex-1">
          <Suspense fallback={<RouteLoader />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/g/:slug" element={<WatchGreetingPage />} />
              <Route path="/m/:slug" element={<PublicMessageWallPage />} />

              <Route path="/occasions" element={<RequireAuth><OccasionsPage /></RequireAuth>} />
              <Route path="/themes" element={<RequireAuth><ThemesPage /></RequireAuth>} />
              <Route path="/customize" element={<RequireAuth><CustomizePage /></RequireAuth>} />
              <Route path="/preview" element={<RequireAuth><PreviewPage /></RequireAuth>} />
              <Route path="/my-greetings" element={<RequireAuth><MyGreetingsPage /></RequireAuth>} />
              <Route path="/messages" element={<RequireAuth><MessageLinksPage /></RequireAuth>} />
              <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
              <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        {!isRecipientView && !isAuthView && !isCustomizeView && <Footer />}
        <NotificationCenter />
      </div>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <GreetingDraftProvider>
          <BrowserRouter>
            <ScrollManager />
            <NotificationProvider>
              <AppShell />
            </NotificationProvider>
          </BrowserRouter>
        </GreetingDraftProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
