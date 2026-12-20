import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Lock, Send, RefreshCw, Pin, Check, ShieldCheck } from 'lucide-react';
import { wishoraApi } from '../../services/api';

const BG_MAP = {
  midnight: { bg: 'linear-gradient(155deg,#0f172a 0%,#1e1b4b 60%,#020617 100%)', light: false },
  aurora: { bg: 'linear-gradient(155deg,#042f2e 0%,#0f766e 50%,#1e1b4b 100%)', light: false },
  warm: { bg: 'linear-gradient(155deg,#431407 0%,#9a3412 52%,#701a75 100%)', light: false },
  ivory: { bg: 'linear-gradient(155deg,#faf7f2 0%,#fef3c7 55%,#fff7ed 100%)', light: true },
};

const EMOJIS = ['💬', '❤️', '🎉', '🥹', '🔥', '🙏', '✨'];

export default function PublicMessageWallPage() {
  const { slug } = useParams();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [activePasscode, setActivePasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [senderName, setSenderName] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [emoji, setEmoji] = useState('💬');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState('');

  const fetchRoom = async (code = activePasscode) => {
    try {
      const data = await wishoraApi.getPublicMessageLink(slug, code);
      setRoom(data);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'This message link could not be found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoom('');
  }, [slug]);

  useEffect(() => {
    if (!room || room.passwordRequired || room.visibilityMode === 'PRIVATE_INBOX') return undefined;
    const timer = setInterval(() => fetchRoom(activePasscode), 10000);
    return () => clearInterval(timer);
  }, [room?.passwordRequired, room?.visibilityMode, activePasscode, slug]);

  const handleUnlock = async (e) => {
    e.preventDefault();
    setActivePasscode(passcodeInput);
    const data = await wishoraApi.getPublicMessageLink(slug, passcodeInput);
    setRoom(data);
    if (data.passwordRequired) {
      setErrorMsg('Incorrect passcode. Please try again.');
    } else {
      setErrorMsg('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSentNotice('');
    if (!message.trim()) {
      setErrorMsg('Please write a message.');
      return;
    }
    if (!anonymous && !senderName.trim()) {
      setErrorMsg('Please enter your name (or choose anonymous if available).');
      return;
    }
    setSending(true);
    try {
      const saved = await wishoraApi.submitPublicMessageResponse(
        slug,
        {
          senderName: anonymous ? 'Anonymous' : senderName.trim(),
          anonymous,
          emoji,
          message: message.trim(),
        },
        activePasscode
      );
      setMessage('');
      setSentNotice(
        room.visibilityMode === 'PRIVATE_INBOX'
          ? `Sent privately to ${room.ownerName}!`
          : 'Your response is now live!'
      );
      if (room.visibilityMode !== 'PRIVATE_INBOX') {
        setRoom((prev) =>
          prev
            ? {
                ...prev,
                responseCount: (prev.responseCount || 0) + 1,
                entries: [saved, ...(prev.entries || [])],
              }
            : prev
        );
      } else {
        setRoom((prev) =>
          prev ? { ...prev, responseCount: (prev.responseCount || 0) + 1 } : prev
        );
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Could not send your response.');
    } finally {
      setSending(false);
    }
  };

  const theme = BG_MAP[room?.bgStyle] || BG_MAP.midnight;
  const textPrimary = theme.light ? 'text-slate-900' : 'text-white';
  const cardSurface = theme.light
    ? 'bg-white/85 border-slate-300/70 text-slate-900'
    : 'bg-black/45 border-white/15 text-white';

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slate-950 text-white">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slate-950 p-6 text-center text-white">
        <div className="max-w-md space-y-2 rounded-3xl border border-white/15 bg-white/5 p-8">
          <p className="font-serif text-2xl font-bold">Link Not Found</p>
          <p className="text-sm text-slate-300">{errorMsg || 'This link may have been deleted.'}</p>
        </div>
      </div>
    );
  }

  if (room.passwordRequired) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4" style={{ background: theme.bg }}>
        <form onSubmit={handleUnlock} className={`w-full max-w-sm rounded-3xl border p-7 backdrop-blur-xl shadow-2xl space-y-4 ${cardSurface}`}>
          <Lock className="mx-auto h-9 w-9 text-amber-400" />
          <div className="text-center">
            <h1 className="font-serif text-2xl font-bold">{room.title}</h1>
            <p className="mt-1 text-xs opacity-75">Enter the passcode to open &amp; respond.</p>
          </div>
          {errorMsg && <p className="text-center text-xs text-rose-400">{errorMsg}</p>}
          <input
            type="password"
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
            placeholder="Passcode"
            className="w-full rounded-xl border border-white/20 bg-black/25 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
          />
          <button type="submit" className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-slate-950">
            Unlock Link
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className={`min-h-[100dvh] px-4 py-8 sm:py-12 ${textPrimary}`} style={{ background: theme.bg }}>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="text-center space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: room.accentColor || '#f59e0b' }}>
            From {room.ownerName}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">{room.title}</h1>
          {room.prompt && <p className="text-sm opacity-85 max-w-lg mx-auto">{room.prompt}</p>}
        </div>

        {/* Response Composer */}
        <form onSubmit={handleSubmit} className={`rounded-3xl border p-5 sm:p-6 backdrop-blur-xl shadow-2xl space-y-4 ${cardSurface}`}>
          {room.expired ? (
            <p className="text-center text-sm text-rose-400 font-semibold">This link has expired and no longer accepts responses.</p>
          ) : room.locked ? (
            <p className="text-center text-sm text-amber-400 font-semibold">Submissions are temporarily paused by {room.ownerName}.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmoji(em)}
                      className={`rounded-full px-2 py-1 text-base transition ${emoji === em ? 'bg-amber-400/25 ring-1 ring-amber-400 scale-110' : 'hover:bg-white/10'}`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
                {room.allowAnonymous && (
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={anonymous}
                      onChange={(e) => setAnonymous(e.target.checked)}
                      className="accent-amber-400"
                    />
                    Send anonymously
                  </label>
                )}
              </div>

              {!anonymous && (
                <input
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  maxLength={100}
                  placeholder="Your name"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-amber-400 focus:outline-none ${
                    theme.light ? 'border-slate-300 bg-white' : 'border-white/15 bg-white/10 placeholder:text-slate-400'
                  }`}
                />
              )}

              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={1500}
                placeholder="Write your message or response..."
                className={`w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm focus:border-amber-400 focus:outline-none ${
                  theme.light ? 'border-slate-300 bg-white' : 'border-white/15 bg-white/10 placeholder:text-slate-400'
                }`}
              />

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
              {sentNotice && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <Check className="h-4 w-4" /> {sentNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-slate-950 transition hover:opacity-95 disabled:opacity-60"
                style={{ background: room.accentColor || '#f59e0b' }}
              >
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send Response'}
              </button>
            </>
          )}
        </form>

        {/* Live Response Feed */}
        {room.visibilityMode === 'PRIVATE_INBOX' ? (
          <div className={`flex items-center justify-center gap-2 rounded-2xl border p-4 text-xs opacity-80 ${cardSurface}`}>
            <ShieldCheck className="h-4 w-4 text-amber-400" />
            Responses are private — only {room.ownerName} can read them.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                Live Responses ({room.entries?.length || 0})
              </p>
              <button
                type="button"
                onClick={() => fetchRoom(activePasscode)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-80 hover:opacity-100"
              >
                <RefreshCw className="h-3 w-3" /> Refresh
              </button>
            </div>

            {(!room.entries || room.entries.length === 0) ? (
              <div className={`rounded-2xl border p-6 text-center text-xs opacity-75 ${cardSurface}`}>
                Be the first to drop a response above!
              </div>
            ) : (
              room.entries.map((entry) => (
                <div key={entry.id} className={`rounded-2xl border p-4 backdrop-blur-md space-y-2 ${cardSurface}`}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <span className="text-base">{entry.emoji}</span>
                      {entry.senderName}
                      {entry.pinned && <Pin className="h-3 w-3 text-amber-400" />}
                    </span>
                    <span className="text-[10px] opacity-65">
                      {new Date(entry.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed">{entry.message}</p>
                  {entry.creatorReply && (
                    <div className="rounded-xl border-l-2 border-amber-400 bg-amber-400/10 px-3 py-2 text-xs">
                      <span className="font-bold text-amber-400">{room.ownerName}: </span>
                      {entry.creatorReply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
