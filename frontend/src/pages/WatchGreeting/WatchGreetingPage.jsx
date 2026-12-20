import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Clock, Sparkles, AlertCircle, CalendarPlus, UserCheck, ArrowRight } from 'lucide-react';
import GreetingExperiencePlayer from '../../components/Animations/GreetingExperiencePlayer';
import { wishoraApi } from '../../services/api';
import { parseThemeConfig, downloadCalendarIcs } from '../../utils/themeUtils';

function ScheduledCountdown({ targetIso, accent }) {
  const [remaining, setRemaining] = useState(() => Math.max(0, new Date(targetIso).getTime() - Date.now()));

  useEffect(() => {
    const id = setInterval(() => {
      setRemaining(Math.max(0, new Date(targetIso).getTime() - Date.now()));
    }, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  const totalSec = Math.floor(remaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  return (
    <div className="mt-5 grid grid-cols-4 gap-2">
      {[
        { label: 'Days', val: days },
        { label: 'Hrs', val: hours },
        { label: 'Min', val: mins },
        { label: 'Sec', val: secs },
      ].map((b) => (
        <div key={b.label} className="rounded-2xl border border-white/15 bg-black/35 py-3">
          <div className="font-display text-2xl font-bold" style={{ color: accent }}>
            {String(b.val).padStart(2, '0')}
          </div>
          <div className="text-[10px] uppercase tracking-wider opacity-70">{b.label}</div>
        </div>
      ))}
    </div>
  );
}

export default function WatchGreetingPage() {
  const { slug } = useParams();
  const viewerStorageKey = `wishora_viewer_${slug}`;
  const [data, setData] = useState(null);
  const [password, setPassword] = useState('');
  const [viewerName, setViewerName] = useState(() => {
    try {
      return sessionStorage.getItem(`wishora_viewer_${slug}`) || '';
    } catch {
      return '';
    }
  });
  const [viewerNameDraft, setViewerNameDraft] = useState('');
  const [checkinBusy, setCheckinBusy] = useState(false);
  const [checkinError, setCheckinError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadGreeting = async (pwd) => {
    setLoading(true);
    setError('');
    try {
      const res = pwd
        ? await wishoraApi.unlockPublicGreeting(slug, pwd, { countOpen: false })
        : await wishoraApi.viewPublicGreeting(slug, null, { countOpen: false });
      setData(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'This greeting link could not be found or has expired.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try {
      setViewerName(sessionStorage.getItem(viewerStorageKey) || '');
    } catch {
      setViewerName('');
    }
    setViewerNameDraft('');
    setCheckinError('');
    loadGreeting();
  }, [slug]);

  useEffect(() => {
    if (data?.recipientName) {
      document.title = `For ${data.recipientName} — ${data.occasionName || 'Special'} Surprise`;
    }
    return () => {
      document.title = 'WISHORA — Every Emotion Deserves an Experience';
    };
  }, [data?.recipientName, data?.occasionName]);

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-wishora-ink text-white">
        <div className="text-center space-y-3">
          <Sparkles className="mx-auto h-10 w-10 animate-spin text-amber-400" />
          <p className="text-sm text-slate-300">Preparing your personalised surprise...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-wishora-ink p-4 text-white">
        <div className="max-w-md rounded-3xl border border-white/15 bg-white/5 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="mt-4 font-serif text-2xl font-bold">Greeting Unavailable</h1>
          <p className="mt-2 text-sm text-slate-300">{error}</p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950"
          >
            Create Your Own on WISHORA
          </Link>
        </div>
      </div>
    );
  }

  const cfg = parseThemeConfig(data?.themeConfigJson);

  if (data?.locked && data?.passwordRequired) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4 text-white" style={{ background: cfg.bgGradient || cfg.bg }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadGreeting(password);
          }}
          className="w-full max-w-md rounded-3xl border border-white/15 bg-black/50 p-8 text-center backdrop-blur-xl"
        >
          <Lock className="mx-auto h-10 w-10" style={{ color: cfg.accent }} />
          <h1 className="mt-4 font-serif text-2xl font-bold">Protected Surprise for {data.recipientName}</h1>
          <p className="mt-1 text-xs text-slate-300">Enter the passcode shared by {data.senderName}</p>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter passcode"
            className="mt-5 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            className="mt-4 w-full rounded-xl py-3 text-xs font-bold text-slate-950"
            style={{ background: cfg.accent }}
          >
            Unlock Greeting
          </button>
        </form>
      </div>
    );
  }

  if (data?.locked && data?.status === 'SCHEDULED') {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4 text-white" style={{ background: cfg.bgGradient || cfg.bg }}>
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-black/45 p-8 text-center backdrop-blur-xl">
          <Clock className="mx-auto h-10 w-10" style={{ color: cfg.accent }} />
          <h1 className="mt-4 font-serif text-2xl font-bold">Almost Time, {data.recipientName}!</h1>
          <p className="mt-2 text-sm text-slate-300">
            {data.senderName} scheduled this {data.occasionName} surprise to unlock on{' '}
            <strong>{new Date(data.scheduledAt).toLocaleString()}</strong>.
          </p>
          <ScheduledCountdown targetIso={data.scheduledAt} accent={cfg.accent} />
          <button
            type="button"
            onClick={() =>
              downloadCalendarIcs({
                title: `${data.occasionName} Surprise from ${data.senderName}`,
                description: `Time-capsule greeting unlocks for ${data.recipientName}!`,
                startIso: data.scheduledAt,
                url: window.location.href,
              })
            }
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/20 transition"
          >
            <CalendarPlus className="h-4 w-4" style={{ color: cfg.accent }} /> Add Unlock Reminder (.ics)
          </button>
        </div>
      </div>
    );
  }

  const handleViewerCheckin = async (e) => {
    e.preventDefault();
    const cleanName = viewerNameDraft.trim();
    if (!cleanName) {
      setCheckinError('Please enter your name so the sender knows who opened & replied.');
      return;
    }
    setCheckinBusy(true);
    setCheckinError('');
    try {
      await wishoraApi.recordPublicOpen(slug, {
        viewerName: cleanName,
        password: password || null,
      });
      try {
        sessionStorage.setItem(viewerStorageKey, cleanName);
      } catch {
        // Ignore storage errors
      }
      // Refresh metadata so any post-open expiry timestamp computed on first open is reflected immediately
      try {
        const refreshed = password
          ? await wishoraApi.unlockPublicGreeting(slug, password, { countOpen: false })
          : await wishoraApi.viewPublicGreeting(slug, null, { countOpen: false });
        setData(refreshed);
      } catch {
        // Ignore refresh error if just opened
      }
      setViewerName(cleanName);
    } catch (err) {
      setCheckinError(err?.response?.data?.message || 'Unable to open greeting right now. Please try again.');
    } finally {
      setCheckinBusy(false);
    }
  };

  const handleSwitchViewer = () => {
    try {
      sessionStorage.removeItem(viewerStorageKey);
    } catch {
      // Ignore storage errors
    }
    setViewerNameDraft(viewerName);
    setViewerName('');
    setCheckinError('');
  };

  if (!viewerName) {
    return (
      <div
        className="flex min-h-[100dvh] items-center justify-center p-4 text-white"
        style={{ background: cfg.bgGradient || cfg.bg }}
      >
        <form
          onSubmit={handleViewerCheckin}
          className="w-full max-w-md rounded-3xl border border-white/15 bg-black/55 p-7 sm:p-8 text-center backdrop-blur-xl shadow-2xl space-y-4"
        >
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10"
            style={{ color: cfg.accent }}
          >
            <UserCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: cfg.accent }}>
              {data.occasionName || 'Celebration'} • From {data.senderName}
            </p>
            <h1 className="mt-1.5 font-serif text-2xl font-bold">
              Who is opening this surprise?
            </h1>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
              Enter your name before unwrapping so <span className="font-semibold text-white">{data.senderName}</span>{' '}
              knows who opened the card and sees your name if you reply in a group.
            </p>
          </div>

          {checkinError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {checkinError}
            </div>
          )}

          <div className="text-left">
            <label htmlFor="viewer-name-input" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Your Name *
            </label>
            <input
              id="viewer-name-input"
              autoFocus
              maxLength={120}
              value={viewerNameDraft}
              onChange={(e) => setViewerNameDraft(e.target.value)}
              placeholder="e.g., Karthik, Divya, Rahul"
              className="w-full rounded-xl border border-white/20 bg-black/45 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={checkinBusy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-slate-950 transition hover:opacity-95 disabled:opacity-60"
            style={{ background: cfg.accent }}
          >
            {checkinBusy ? 'Opening...' : 'Continue to Surprise'}
            {!checkinBusy && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col"
      style={{ background: cfg.bgGradient || cfg.bg }}
    >
      <div className="flex-1 w-full">
        <GreetingExperiencePlayer
          greeting={data}
          fullScreen
          unlockedPassword={password}
          viewerName={viewerName}
          onChangeViewerName={handleSwitchViewer}
        />
      </div>
      <div className="relative z-20 py-4 px-4 text-center flex flex-wrap items-center justify-center gap-2">
        {data?.expiresAt && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-black/55 px-3.5 py-2 text-xs text-rose-200 backdrop-blur-md">
            <Clock className="h-3.5 w-3.5 text-rose-300" />
            Available until {new Date(data.expiresAt).toLocaleString()}
          </span>
        )}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-4 py-2 text-xs text-slate-200 backdrop-blur-md hover:text-white transition"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          Create a personalised surprise like this on WISHORA
        </Link>
      </div>
    </div>
  );
}
