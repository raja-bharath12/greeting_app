import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Clock, Sparkles, AlertCircle, CalendarPlus } from 'lucide-react';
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
  const [data, setData] = useState(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadGreeting = async (pwd) => {
    setLoading(true);
    setError('');
    try {
      const res = pwd
        ? await wishoraApi.unlockPublicGreeting(slug, pwd)
        : await wishoraApi.viewPublicGreeting(slug);
      setData(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'This greeting link could not be found or has expired.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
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

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col"
      style={{ background: cfg.bgGradient || cfg.bg }}
    >
      <div className="flex-1 w-full">
        <GreetingExperiencePlayer greeting={data} fullScreen unlockedPassword={password} />
      </div>
      <div className="relative z-20 py-4 px-4 text-center">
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
