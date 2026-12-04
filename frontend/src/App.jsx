import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { GreetingDraftProvider } from './contexts/GreetingDraftContext';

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
            <Route path="/occasions" element={<OccasionsPage />} />
            <Route path="/themes" element={<ThemesPage />} />
            <Route path="/customize" element={<CustomizePage />} />
            <Route path="/preview" element={<PreviewPage />} />
            <Route path="/my-greetings" element={<MyGreetingsPage />} />
            <Route path="/reminders" element={<RemindersPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/g/:slug" element={<WatchGreetingPage />} />
          </Routes>
        </Suspense>
      </main>
      {!isRecipientView && !isAuthView && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <GreetingDraftProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </GreetingDraftProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
