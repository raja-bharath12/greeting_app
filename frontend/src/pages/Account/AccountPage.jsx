import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { User, Lock, Eye, EyeOff, CheckCircle2, LogOut, Sparkles, Bell } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function AccountPage() {
  const { user, loading, updateProfile, changePassword, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setAvatarUrl(user.avatarUrl || '');
    }
  }, [user]);

  if (!loading && !user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (!user) {
    return null;
  }

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    if (name.trim().length < 2) {
      setProfileErr('Display name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({ name: name.trim(), avatarUrl: avatarUrl.trim() });
      setProfileMsg('Profile details updated.');
    } catch (err) {
      setProfileErr(err?.response?.data?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    if (newPassword.length < 8) {
      setPwdErr('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdErr('New passwords do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg('Password changed successfully.');
    } catch (err) {
      setPwdErr(err?.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPwd(false);
    }
  };

  const initials = (user.name || user.email || 'W')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="wishora-shell py-8 sm:py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="h-14 w-14 rounded-2xl object-cover border border-amber-400/40"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-600 font-display text-lg font-bold text-white shadow-glow">
              {initials}
            </div>
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">Account Settings</p>
            <h1 className="font-serif text-3xl font-bold">{user.name}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/my-greetings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:bg-white/10"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" /> My Greetings
          </Link>
          <Link
            to="/reminders"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:bg-white/10"
          >
            <Bell className="h-3.5 w-3.5 text-amber-400" /> Reminders
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 px-3.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Information */}
        <form onSubmit={handleProfileSave} className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold flex items-center gap-2">
            <User className="h-5 w-5 text-amber-400" /> Profile Information
          </h2>

          {profileErr && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-400">
              {profileErr}
            </div>
          )}
          {profileMsg && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> {profileMsg}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Display Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Email Address</label>
            <input
              disabled
              value={user.email}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/60 dark:bg-white/[0.02] px-4 py-2.5 text-sm opacity-70 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Optional Avatar Image URL</label>
            <input
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:opacity-95 disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Security / Change Password */}
        <form onSubmit={handlePasswordChange} className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold flex items-center gap-2">
              <Lock className="h-5 w-5 text-amber-400" /> Password & Security
            </h2>
            <button
              type="button"
              onClick={() => setShowPasswords((s) => !s)}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
            >
              {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>

          {pwdErr && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-400">
              {pwdErr}
            </div>
          )}
          {pwdMsg && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> {pwdMsg}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Current Password</label>
            <input
              required
              type={showPasswords ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">New Password (min 8 chars)</label>
            <input
              required
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Confirm New Password</label>
            <input
              required
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingPwd}
            className="rounded-xl border border-amber-400/50 bg-amber-400/15 px-5 py-2.5 text-xs font-bold text-amber-400 hover:bg-amber-400 hover:text-slate-950 transition disabled:opacity-60"
          >
            {savingPwd ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
