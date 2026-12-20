import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Sparkles, Sun, Moon, Menu, X, LogOut, Shield, Bell } from 'lucide-react';
import { useUiTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';

export default function Navbar() {
  const { darkMode, toggleTheme } = useUiTheme();
  const { user, logout } = useAuth();
  const { unreadCount, openInbox } = useNotifications();
  const { draft, resetDraft } = useGreetingDraft();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const hasActiveDraft = Boolean(
    draft?.recipientName?.trim() ||
      draft?.message?.trim() ||
      (draft?.media?.length || 0) > 0 ||
      draft?.customMusicUrl ||
      draft?.customThemeConfigJson
  );
  const resumeStep = Math.min(5, Math.max(1, Number(draft?.maxUnlockedStep) || 1));

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive
        ? 'text-amber-500 dark:text-amber-300'
        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 dark:border-white/10 bg-white/80 dark:bg-wishora-ink/80 backdrop-blur-xl">
      <div className="wishora-shell flex items-center justify-between py-3 sm:py-3.5">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-600 text-white shadow-glow transition-transform group-hover:scale-105">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-wider text-slate-900 dark:text-white">
              WISHORA
            </span>
            <p className="hidden text-[10px] uppercase tracking-[0.18em] text-slate-500 dark:text-amber-300/80 sm:block">
              Every Emotion Deserves an Experience
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          <NavLink to="/occasions" className={navLinkClass}>Occasions</NavLink>
          <NavLink to="/themes" className={navLinkClass}>Themes</NavLink>
          <NavLink to="/customize" className={navLinkClass}>Greeting Studio</NavLink>
          <NavLink to="/my-greetings" className={navLinkClass}>My Greetings</NavLink>
          <NavLink to="/messages" className={navLinkClass}>Message Links</NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1"><Shield className="h-3.5 w-3.5" /> Admin</span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleTheme}
            aria-label="Toggle light and dark theme"
            className="rounded-xl border border-slate-200 dark:border-white/10 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition"
          >
            {darkMode ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
          </button>

          {user && (
            <button
              type="button"
              onClick={() => openInbox(null)}
              aria-label={`Open replies inbox (${unreadCount} unread)`}
              title="Replies & RSVPs Inbox"
              className="relative rounded-xl border border-slate-200 dark:border-white/10 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow ring-2 ring-white dark:ring-wishora-ink">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          )}

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/account"
                title="Account Settings"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-[10px] font-bold text-white">
                  {(user.name || user.email || 'U')[0].toUpperCase()}
                </span>
                {user.name.split(' ')[0]}
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="rounded-xl p-2 text-slate-500 hover:text-rose-500 transition"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 transition"
            >
              Sign In
            </Link>
          )}

          {hasActiveDraft && (
            <Link
              to={`/customize?step=${resumeStep}`}
              title={draft.recipientName ? `Resume draft for ${draft.recipientName}` : 'Resume active greeting draft'}
              className="hidden xl:inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-400/20 transition"
            >
              Resume Draft{draft.recipientName ? `: ${draft.recipientName.split(' ')[0]}` : ''}
            </Link>
          )}

          <Link
            to="/occasions"
            onClick={() => resetDraft()}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-glow hover:opacity-95 transition"
          >
            + New Greeting
          </Link>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-xl p-2 text-slate-700 dark:text-slate-200 lg:hidden"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-wishora-ink px-4 py-4 lg:hidden space-y-2">
          <Link onClick={() => setMobileOpen(false)} to="/occasions" className="block py-1.5 text-sm font-medium">Occasions</Link>
          <Link onClick={() => setMobileOpen(false)} to="/themes" className="block py-1.5 text-sm font-medium">Themes</Link>
          <Link onClick={() => setMobileOpen(false)} to="/customize" className="block py-1.5 text-sm font-medium">Greeting Studio</Link>
          {hasActiveDraft && (
            <Link
              onClick={() => setMobileOpen(false)}
              to={`/customize?step=${resumeStep}`}
              className="block py-1.5 text-sm font-semibold text-amber-500 dark:text-amber-300"
            >
              Resume Draft{draft.recipientName ? ` (${draft.recipientName})` : ''}
            </Link>
          )}
          <Link onClick={() => { resetDraft(); setMobileOpen(false); }} to="/occasions" className="block py-1.5 text-sm font-semibold text-rose-500">+ Start New Greeting</Link>
          <Link onClick={() => setMobileOpen(false)} to="/my-greetings" className="block py-1.5 text-sm font-medium">My Greetings</Link>
          <Link onClick={() => setMobileOpen(false)} to="/messages" className="block py-1.5 text-sm font-medium">Message Links</Link>
          {user ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openInbox(null);
                }}
                className="flex w-full items-center justify-between py-1.5 text-sm font-medium"
              >
                <span>Replies &amp; RSVPs Inbox</span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                    {unreadCount} new
                  </span>
                )}
              </button>
              <Link onClick={() => setMobileOpen(false)} to="/account" className="block py-1.5 text-sm font-medium">Account Settings</Link>
              {user.role === 'ADMIN' && <Link onClick={() => setMobileOpen(false)} to="/admin" className="block py-1.5 text-sm font-medium">Admin</Link>}
              <button onClick={() => { logout(); setMobileOpen(false); }} className="py-1.5 text-sm font-medium text-rose-500">Sign Out</button>
            </>
          ) : (
            <Link onClick={() => setMobileOpen(false)} to="/auth" className="block text-sm font-semibold text-amber-400">Sign In / Register</Link>
          )}
        </div>
      )}
    </header>
  );
}
