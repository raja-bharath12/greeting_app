import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Wand2,
  X,
} from 'lucide-react';
import authShowcaseImg from '../../assets/auth-showcase.jpg';
import { isFirebaseConfigured, signInWithGooglePopup } from '../../config/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { wishoraApi } from '../../services/api';

function getPasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: '', color: 'bg-slate-600' };
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  if (score <= 1) return { score: 1, label: 'Weak (use 8+ chars)', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-400' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-emerald-400' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-500' };
}

function extractApiError(err, fallback = 'Unable to authenticate. Please verify your details.') {
  const details = err?.response?.data?.details;
  if (details && typeof details === 'object') {
    const firstMsg = Object.values(details)[0];
    if (firstMsg) return String(firstMsg);
  }
  return err?.response?.data?.message || fallback;
}

function PasswordStrengthBar({ password }) {
  if (!password) return null;
  const strength = getPasswordStrength(password);
  return (
    <div className="mt-2 space-y-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={`h-1 flex-1 rounded-full ${
              strength.score >= level ? strength.color : 'bg-slate-200 dark:bg-white/10'
            }`}
          />
        ))}
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Strength: <span className="font-semibold">{strength.label}</span>
      </p>
    </div>
  );
}

function GoogleLogo({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

const SHOWCASE_HIGHLIGHTS = [
  {
    icon: Wand2,
    title: '3D Interactive Reveals',
    desc: 'Gift boxes, wax-seal envelopes, birthday candles & velvet curtains.',
  },
  {
    icon: Globe2,
    title: 'AI Wishes in 5 Languages',
    desc: 'English, Tamil, Hindi, Malayalam & Telugu typography built in.',
  },
  {
    icon: BarChart3,
    title: 'Live Opens & Smart Reminders',
    desc: 'Track views, collect guest RSVPs, and save cherished dates.',
  },
];

const DEV_GOOGLE_ACCOUNTS = [
  {
    name: 'Aarav Sharma',
    email: 'demo@wishora.com',
    badge: 'Demo Creator',
    gradient: 'from-amber-400 to-rose-500',
  },
  {
    name: 'Priya Nair',
    email: 'priya.wishora@gmail.com',
    badge: 'Google Profile',
    gradient: 'from-indigo-400 to-fuchsia-500',
  },
];

function GoogleChooserModal({ open, onClose, onSelectAccount, busy, error, firebaseEnabled }) {
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');

  if (!open) return null;

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (!customName.trim() || !customEmail.trim()) return;
    onSelectAccount({ name: customName.trim(), email: customEmail.trim() });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-signin-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-white/15 dark:bg-[#171324] dark:text-slate-100"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/15 dark:bg-white/10">
              <GoogleLogo className="h-5 w-5" />
            </div>
            <div>
              <h2 id="google-signin-title" className="text-base font-bold">
                Continue with Google
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose an account for <span className="font-semibold text-amber-500">WISHORA</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Google sign-in modal"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
          {firebaseEnabled
            ? 'Google Sign-In is ready.'
            : 'Development Mode: Select a Google test account or enter any name and email to sign in instantly.'}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-500 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="mt-4 space-y-2.5">
          {DEV_GOOGLE_ACCOUNTS.map((acct) => (
            <button
              key={acct.email}
              type="button"
              disabled={busy}
              onClick={() => onSelectAccount({ name: acct.name, email: acct.email })}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-amber-400/60 hover:bg-amber-400/5 disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br ${acct.gradient} text-xs font-bold text-white`}
                >
                  {acct.name[0]}
                </div>
                <div>
                  <p className="text-sm font-semibold">{acct.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{acct.email}</p>
                </div>
              </div>
              <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                {acct.badge}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-4 border-t border-slate-200 pt-4 dark:border-white/10">
          {!customOpen ? (
            <button
              type="button"
              onClick={() => setCustomOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-2.5 text-xs font-semibold text-slate-600 hover:border-amber-400 hover:text-amber-500 dark:border-white/20 dark:text-slate-300"
            >
              <User className="h-3.5 w-3.5" />
              Use another Google account
            </button>
          ) : (
            <form onSubmit={handleCustomSubmit} className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                />
                <input
                  required
                  type="email"
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {busy ? 'Signing in...' : 'Continue'}
                </button>
                <button
                  type="button"
                  onClick={() => setCustomOpen(false)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 dark:border-white/15 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, login, register, loginWithGoogle, loginWithFirebase, forgotPassword, resetPassword } = useAuth();

  const [viewMode, setViewMode] = useState(() =>
    location.search.includes('mode=register') ? 'register' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password state
  const [forgotStep, setForgotStep] = useState('request'); // 'request' | 'verify'
  const [resetCode, setResetCode] = useState('');
  const [devResetCode, setDevResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Google sign-in modal state
  const isLocalHost =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [authConfig, setAuthConfig] = useState({
    loaded: false,
    firebaseEnabled: isFirebaseConfigured && !isLocalHost,
    googleDevEnabled: isLocalHost,
    environment: isLocalHost ? 'development' : 'production',
  });

  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const from = location.state?.from;
  const redirectTo = from
    ? `${from.pathname || '/my-greetings'}${from.search || ''}`
    : '/my-greetings';
  const isRegister = viewMode === 'register';
  const isForgot = viewMode === 'forgot';

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  useEffect(() => {
    let active = true;
    let retryTimer = null;
    const loadAuthConfig = (attempt = 0) => {
      wishoraApi
        .getAuthConfig()
        .then((cfg) => {
          if (active) {
            setAuthConfig({ ...cfg, loaded: true });
          }
        })
        .catch(() => {
          if (active && attempt < 2) {
            retryTimer = setTimeout(() => loadAuthConfig(attempt + 1), 3000);
          }
        });
    };
    loadAuthConfig();
    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, []);

  const activePassword = isForgot ? newPassword : password;
  const strength = getPasswordStrength(activePassword);

  const switchView = (nextMode) => {
    setViewMode(nextMode);
    setError('');
    setInfoMessage('');
    if (nextMode === 'forgot') {
      setForgotStep('request');
      setResetCode('');
      setDevResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (isRegister) {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      if (isRegister) {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRequestResetCode = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setBusy(true);
    try {
      const res = await forgotPassword(email.trim());
      setInfoMessage(res.message);
      setDevResetCode(res.devResetCode || '');
      setForgotStep('verify');
    } catch (err) {
      setError(extractApiError(err, 'Unable to send reset code. Please check your email address.'));
    } finally {
      setBusy(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (resetCode.trim().length < 4) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      await resetPassword({
        email: email.trim(),
        code: resetCode.trim(),
        newPassword,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Invalid or expired verification code.'));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleButtonClick = async () => {
    setError('');
    setInfoMessage('');

    let effectiveConfig = authConfig;
    if (!(isFirebaseConfigured && effectiveConfig.firebaseEnabled) && !effectiveConfig.loaded) {
      setBusy(true);
      try {
        const fresh = await wishoraApi.getAuthConfig();
        effectiveConfig = { ...fresh, loaded: true };
        setAuthConfig(effectiveConfig);
      } catch {
        setBusy(false);
        setError('Could not reach authentication server. Please retry in a moment.');
        return;
      }
      setBusy(false);
    }

    if (isFirebaseConfigured && effectiveConfig.firebaseEnabled) {
      setBusy(true);
      try {
        const cred = await signInWithGooglePopup();
        const idToken = await cred.user.getIdToken();
        await loginWithFirebase(idToken);
        navigate(redirectTo, { replace: true });
      } catch (err) {
        const code = err?.code || '';
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          setInfoMessage('Google sign-in was cancelled.');
        } else if (
          (code === 'auth/operation-not-allowed' || code === 'auth/unauthorized-domain') &&
          effectiveConfig.googleDevEnabled
        ) {
          setError(
            'Enable Google Sign-In & add localhost under Firebase Authentication → Settings, or choose a development account below.'
          );
          setGoogleModalOpen(true);
        } else if (err?.response) {
          setError(extractApiError(err, 'Google sign-in failed. Please try again.'));
        } else {
          setError(err?.message || 'Google sign-in failed. Please try again.');
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (effectiveConfig.googleDevEnabled) {
      setGoogleModalOpen(true);
      return;
    }

    setError('Google sign-in is currently unavailable. Please sign in with email and password.');
  };

  const handleGoogleAccountSelect = async (account) => {
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle(account);
      setGoogleModalOpen(false);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Google sign-in failed. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100dvh-4.25rem)] items-center justify-center overflow-hidden py-3 sm:py-4">
      {/* Subtle ambient depth glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl"
      />

      <div className="wishora-shell relative z-10 flex items-center justify-center">
        <div className="grid w-full max-w-[1080px] overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white/90 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#13101d]/95 lg:grid-cols-12 lg:min-h-[560px]">
          {/* Mobile Compact Visual Header */}
          <div className="relative h-36 overflow-hidden bg-[#0d0b14] text-white lg:hidden">
            <img
              src={authShowcaseImg}
              alt="WISHORA interactive celebration showcase"
              className="h-full w-full object-cover object-center opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0b14] via-[#0d0b14]/55 to-[#0d0b14]/40" />
            <div className="absolute inset-0 flex flex-col justify-between p-4">
              <Link to="/" className="inline-flex w-fit items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-600 text-white shadow-glow">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <span className="font-display text-sm font-bold tracking-wider">WISHORA</span>
              </Link>
              <p className="font-serif text-lg font-bold leading-snug">
                Every Emotion Deserves an <span className="gradient-text">Experience.</span>
              </p>
            </div>
          </div>

          {/* Left Picture & Brand Showcase Column (Desktop) */}
          <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0d0b14] p-7 text-white lg:col-span-7 lg:flex xl:p-8">
            <img
              src={authShowcaseImg}
              alt="WISHORA glowing invitation envelope and floating lanterns"
              className="absolute inset-0 h-full w-full object-cover object-center scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0d0b14]/92 via-[#0d0b14]/45 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0b14]/95 via-[#0d0b14]/20 to-[#0d0b14]/55" />

            {/* Top Website Name & Badge */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <Link to="/" className="group flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-600 text-white shadow-glow transition-transform group-hover:scale-105">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <span className="font-display text-lg font-bold tracking-wider text-white">WISHORA</span>
                  <p className="text-[9px] uppercase tracking-[0.2em] text-amber-300/90">
                    Every Emotion Deserves an Experience
                  </p>
                </div>
              </Link>

              <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[10px] font-medium text-amber-200 backdrop-blur-md">
                24+ Occasions • Free Studio
              </span>
            </div>

            {/* Bottom Brand Story & Pro Highlights */}
            <div className="relative z-10 max-w-md space-y-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-md">
                  <Sparkles className="h-3 w-3" /> Interactive Celebration Studio
                </span>
                <h2 className="font-serif text-2xl font-bold leading-tight xl:text-3xl">
                  Turn every milestone into a memory they{' '}
                  <span className="gradient-text">unwrap.</span>
                </h2>
                <p className="text-xs leading-relaxed text-slate-300">
                  Design 3D interactive cards, AI-crafted wishes, curated photo reels, and instant shareable links.
                </p>
              </div>

              <div className="space-y-2">
                {SHOWCASE_HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/35 px-3 py-2 backdrop-blur-md"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-white leading-tight">{item.title}</p>
                        <p className="truncate text-[10px] text-slate-300">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 border-t border-white/10 pt-3 text-[10px] text-slate-400">
                <span>75+ Themes</span>
                <span>•</span>
                <span>WhatsApp & QR Ready</span>
                <span>•</span>
                <span>No Recipient Sign-up</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel Column */}
          <div className="flex flex-col justify-center p-5 sm:p-7 lg:col-span-5">
            <div className="mx-auto w-full max-w-md">
              <div className="mb-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-500">
                  {isForgot ? 'Account Recovery' : isRegister ? 'Get Started Free' : 'Creator Workspace'}
                </p>
                <h1 className="mt-0.5 font-serif text-2xl font-bold text-slate-900 dark:text-white sm:text-[1.7rem]">
                  {isForgot
                    ? 'Reset Your Password'
                    : isRegister
                    ? 'Create Your Account'
                    : 'Welcome Back'}
                </h1>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {isForgot
                    ? 'Enter your email for a 6-digit verification code and set a new password.'
                    : isRegister
                    ? 'Save drafts, track live open counts, and sync celebration reminders.'
                    : 'Sign in to access saved greetings, open analytics, and reminders.'}
                </p>
              </div>

              {!isForgot && (
                <>
                  {/* Mode Switcher */}
                  <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-white/5">
                    <button
                      type="button"
                      onClick={() => switchView('login')}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        !isRegister
                          ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-900 dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => switchView('register')}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        isRegister
                          ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-900 dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>

                  {/* Continue with Google Button */}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGoogleButtonClick}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/10"
                  >
                    <GoogleLogo className="h-4 w-4" />
                    Continue with Google
                  </button>

                  {/* Hairline Divider */}
                  <div className="my-3 flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
                    <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      or with email
                    </span>
                    <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
                  </div>
                </>
              )}

              {error && (
                <div className="mb-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-300">
                  {error}
                </div>
              )}

              {infoMessage && (
                <div className="mb-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-700 dark:text-emerald-300">
                  {infoMessage}
                </div>
              )}

              {!error && !infoMessage && from && !isForgot && (
                <div className="mb-3 rounded-xl border border-amber-400/35 bg-amber-400/10 p-2.5 text-xs text-amber-700 dark:text-amber-300">
                  Please sign in or create a free account to continue.
                </div>
              )}

              <AnimatePresence mode="wait">
                {!isForgot ? (
                  <motion.form
                    key={viewMode}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    onSubmit={handleAuthSubmit}
                    className="space-y-2.5"
                  >
                    {isRegister && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter your full name"
                            autoComplete="name"
                            className="w-full rounded-xl border border-slate-200 bg-white/80 py-2 pl-9 pr-3 text-sm focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          autoComplete="email"
                          className="w-full rounded-xl border border-slate-200 bg-white/80 py-2 pl-9 pr-3 text-sm focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          Password
                        </label>
                        {!isRegister && (
                          <button
                            type="button"
                            onClick={() => switchView('forgot')}
                            className="text-[11px] font-semibold text-amber-600 hover:text-amber-500 dark:text-amber-300 dark:hover:text-amber-200"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          required
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
                          autoComplete={isRegister ? 'new-password' : 'current-password'}
                          className="w-full rounded-xl border border-slate-200 bg-white/80 py-2 pl-9 pr-9 text-sm focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>

                      {isRegister && <PasswordStrengthBar password={password} />}
                    </div>

                    {isRegister && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          Confirm Password
                        </label>
                        <div className="relative">
                          <CheckCircle2
                            className={`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
                              confirmPassword && confirmPassword === password
                                ? 'text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          />
                          <input
                            required
                            type={showPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter your password"
                            autoComplete="new-password"
                            className="w-full rounded-xl border border-slate-200 bg-white/80 py-2 pl-9 pr-3 text-sm focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 py-2.5 text-xs font-bold text-white shadow-glow transition hover:opacity-95 disabled:opacity-60"
                    >
                      {busy ? 'Authenticating...' : isRegister ? 'Create Free Account' : 'Sign In'}
                      {!busy && <ArrowRight className="h-3.5 w-3.5" />}
                    </button>
                  </motion.form>
                ) : (
                  <motion.div
                    key={`forgot-${forgotStep}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    <button
                      type="button"
                      onClick={() => switchView('login')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-amber-500 dark:text-slate-300"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
                    </button>

                    {forgotStep === 'request' ? (
                      <form onSubmit={handleRequestResetCode} className="space-y-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                            Account Email Address
                          </label>
                          <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                              required
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@example.com"
                              autoComplete="email"
                              className="w-full rounded-xl border border-slate-200 bg-white/80 py-2 pl-9 pr-3 text-sm focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={busy}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 py-2.5 text-xs font-bold text-white shadow-glow transition hover:opacity-95 disabled:opacity-60"
                        >
                          {busy ? 'Sending Code...' : 'Send 6-Digit Reset Code'}
                          {!busy && <ArrowRight className="h-3.5 w-3.5" />}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleResetPasswordSubmit} className="space-y-3">
                        {devResetCode && (
                          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-400/10 p-2.5 text-xs">
                            <div>
                              <p className="font-semibold text-amber-700 dark:text-amber-300">
                                Dev Verification Code
                              </p>
                              <p className="font-mono text-sm font-bold tracking-[0.2em] text-slate-900 dark:text-white">
                                {devResetCode}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setResetCode(devResetCode)}
                              className="rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-300"
                            >
                              Auto-fill
                            </button>
                          </div>
                        )}

                        <div>
                          <div className="mb-1 flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                              6-Digit Verification Code
                            </label>
                            <button
                              type="button"
                              onClick={() => setForgotStep('request')}
                              className="text-[11px] font-semibold text-amber-600 hover:underline dark:text-amber-300"
                            >
                              Change email / resend
                            </button>
                          </div>
                          <div className="relative">
                            <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                              required
                              inputMode="numeric"
                              maxLength={6}
                              value={resetCode}
                              onChange={(e) => setResetCode(e.target.value)}
                              placeholder="Enter 6-digit code"
                              className="w-full rounded-xl border border-slate-200 bg-white/80 py-2 pl-9 pr-3 font-mono text-sm tracking-[0.2em] focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                            New Password
                          </label>
                          <div className="relative">
                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                              required
                              type={showPassword ? 'text' : 'password'}
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="At least 8 characters"
                              autoComplete="new-password"
                              className="w-full rounded-xl border border-slate-200 bg-white/80 py-2 pl-9 pr-9 text-sm focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((s) => !s)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                          <PasswordStrengthBar password={newPassword} />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                            Confirm New Password
                          </label>
                          <div className="relative">
                            <CheckCircle2
                              className={`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
                                confirmNewPassword && confirmNewPassword === newPassword
                                  ? 'text-emerald-400'
                                  : 'text-slate-400'
                              }`}
                            />
                            <input
                              required
                              type={showPassword ? 'text' : 'password'}
                              value={confirmNewPassword}
                              onChange={(e) => setConfirmNewPassword(e.target.value)}
                              placeholder="Re-enter new password"
                              autoComplete="new-password"
                              className="w-full rounded-xl border border-slate-200 bg-white/80 py-2 pl-9 pr-3 text-sm focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-white/5"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={busy}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 py-2.5 text-xs font-bold text-white shadow-glow transition hover:opacity-95 disabled:opacity-60"
                        >
                          {busy ? 'Updating Password...' : 'Reset Password & Sign In'}
                          {!busy && <ArrowRight className="h-3.5 w-3.5" />}
                        </button>
                      </form>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-200/80 pt-3.5 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400" />
                <span>Any greetings or dates saved in this browser sync automatically.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {googleModalOpen && authConfig.googleDevEnabled && (
          <GoogleChooserModal
            open={googleModalOpen}
            onClose={() => {
              setGoogleModalOpen(false);
              setError('');
            }}
            onSelectAccount={handleGoogleAccountSelect}
            busy={busy}
            error={error}
            firebaseEnabled={authConfig.firebaseEnabled}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
