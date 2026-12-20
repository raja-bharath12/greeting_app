import { useEffect, useState } from 'react';
import {
  Plus, Copy, Check, ExternalLink, Lock, Unlock, Trash2, Pin, EyeOff, Eye,
  MessageSquare, Send, RefreshCw, Shield, Globe, MessagesSquare, X
} from 'lucide-react';
import { wishoraApi } from '../../services/api';

const MODE_OPTIONS = [
  { id: 'PUBLIC_WALL', label: 'Public Wall', icon: Globe, desc: 'Everyone opening the link sees all responses live' },
  { id: 'TWO_WAY_THREAD', label: 'Two-Way Thread', icon: MessagesSquare, desc: 'Everyone sees responses + your replies directly underneath' },
  { id: 'PRIVATE_INBOX', label: 'Private Inbox', icon: Shield, desc: 'Only you see submitted messages (ideal for feedback/confessions)' },
];

const BG_OPTIONS = [
  { id: 'midnight', label: 'Midnight', css: 'linear-gradient(135deg,#0f172a,#1e1b4b)' },
  { id: 'aurora', label: 'Aurora', css: 'linear-gradient(135deg,#042f2e,#0f766e,#1e1b4b)' },
  { id: 'warm', label: 'Warm Sunset', css: 'linear-gradient(135deg,#431407,#9a3412,#701a75)' },
  { id: 'ivory', label: 'Ivory Light', css: 'linear-gradient(135deg,#faf7f2,#fef3c7)' },
];

export default function MessageLinksPage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [savingReplyId, setSavingReplyId] = useState(null);

  const [form, setForm] = useState({
    title: '',
    prompt: '',
    visibilityMode: 'PUBLIC_WALL',
    allowAnonymous: true,
    passcode: '',
    customSlug: '',
    bgStyle: 'midnight',
    accentColor: '#f59e0b',
    expiresAt: '',
  });
  const [creating, setCreating] = useState(false);

  const loadRooms = async () => {
    try {
      const data = await wishoraApi.listMessageLinks();
      setRooms(data);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Could not load message links.');
    } finally {
      setLoading(false);
    }
  };

  const loadDetail = async (id) => {
    try {
      const data = await wishoraApi.getMessageLinkDetail(id);
      setDetail(data);
      setRooms((prev) => prev.map((r) => (r.id === id ? data.room : r)));
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Could not load responses.');
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  useEffect(() => {
    if (!activeRoomId) return undefined;
    loadDetail(activeRoomId);
    const timer = setInterval(() => loadDetail(activeRoomId), 12000);
    return () => clearInterval(timer);
  }, [activeRoomId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setErrorMsg('Please enter a title for your message link.');
      return;
    }
    setErrorMsg('');
    setCreating(true);
    try {
      const payload = {
        title: form.title.trim(),
        prompt: form.prompt.trim() || null,
        visibilityMode: form.visibilityMode,
        allowAnonymous: form.allowAnonymous,
        passcode: form.passcode.trim() || null,
        customSlug: form.customSlug.trim() || null,
        bgStyle: form.bgStyle,
        accentColor: form.accentColor,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      };
      const created = await wishoraApi.createMessageLink(payload);
      setRooms((prev) => [created, ...prev]);
      setActiveRoomId(created.id);
      setShowCreate(false);
      setForm({
        title: '',
        prompt: '',
        visibilityMode: 'PUBLIC_WALL',
        allowAnonymous: true,
        passcode: '',
        customSlug: '',
        bgStyle: 'midnight',
        accentColor: '#f59e0b',
        expiresAt: '',
      });
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Could not create link.');
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async (slug) => {
    const url = `${window.location.origin}/m/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(''), 1800);
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  const toggleLock = async (room) => {
    const updated = await wishoraApi.updateMessageLink(room.id, { locked: !room.locked });
    setRooms((prev) => prev.map((r) => (r.id === room.id ? updated : r)));
    if (detail?.room?.id === room.id) {
      setDetail((prev) => (prev ? { ...prev, room: updated } : prev));
    }
  };

  const handleDeleteRoom = async (roomId) => {
    if (!window.confirm('Delete this message link and all responses permanently?')) return;
    await wishoraApi.deleteMessageLink(roomId);
    setRooms((prev) => prev.filter((r) => r.id !== roomId));
    if (activeRoomId === roomId) {
      setActiveRoomId(null);
      setDetail(null);
    }
  };

  const handleReply = async (entryId) => {
    const text = (replyDrafts[entryId] || '').trim();
    setSavingReplyId(entryId);
    try {
      const updated = await wishoraApi.replyMessageEntry(entryId, text);
      setDetail((prev) =>
        prev
          ? { ...prev, entries: prev.entries.map((e) => (e.id === entryId ? updated : e)) }
          : prev
      );
      setReplyDrafts((prev) => ({ ...prev, [entryId]: '' }));
    } finally {
      setSavingReplyId(null);
    }
  };

  const toggleModerate = async (entry, patch) => {
    const updated = await wishoraApi.moderateMessageEntry(entry.id, patch);
    setDetail((prev) =>
      prev
        ? { ...prev, entries: prev.entries.map((e) => (e.id === entry.id ? updated : e)) }
        : prev
    );
  };

  const handleDeleteEntry = async (entryId) => {
    await wishoraApi.deleteMessageEntry(entryId);
    setDetail((prev) =>
      prev
        ? {
            ...prev,
            entries: prev.entries.filter((e) => e.id !== entryId),
            room: { ...prev.room, responseCount: Math.max(0, (prev.room.responseCount || 1) - 1) },
          }
        : prev
    );
  };

  return (
    <div className="wishora-shell py-8 sm:py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">
            Standalone Live Response Links
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold">Message Links</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Share a single link without creating a greeting card. Responses reflect live when the link is opened.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow-glow"
        >
          {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showCreate ? 'Close Form' : 'New Message Link'}
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400">
          {errorMsg}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 border border-amber-400/25"
        >
          <h2 className="font-serif text-xl font-bold">Create a Shareable Message Link</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Title *
              </label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Send me an honest message!"
                maxLength={140}
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3.5 py-2 text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Custom Link Slug (Optional)
              </label>
              <input
                value={form.customSlug}
                onChange={(e) => setForm({ ...form, customSlug: e.target.value })}
                placeholder="e.g., ask-raja"
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3.5 py-2 text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Short Prompt / Instructions (Optional)
            </label>
            <textarea
              rows={2}
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              placeholder="Write a wish, question, feedback, or memory..."
              maxLength={500}
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3.5 py-2 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {MODE_OPTIONS.map((m) => {
              const Icon = m.icon;
              const active = form.visibilityMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setForm({ ...form, visibilityMode: m.id })}
                  className={`rounded-2xl border p-3 text-left transition ${
                    active ? 'border-amber-400 bg-amber-400/15' : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <Icon className="h-4 w-4 text-amber-500" /> {m.label}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{m.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-4 items-end">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Optional Passcode
              </label>
              <input
                type="password"
                value={form.passcode}
                onChange={(e) => setForm({ ...form, passcode: e.target.value })}
                placeholder="Leave blank for open link"
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Expires At (Optional)
              </label>
              <input
                type="datetime-local"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Page Theme
              </label>
              <div className="flex gap-1.5">
                {BG_OPTIONS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    title={bg.label}
                    onClick={() => setForm({ ...form, bgStyle: bg.id })}
                    className={`h-8 flex-1 rounded-lg border-2 ${form.bgStyle === bg.id ? 'border-amber-400 scale-105' : 'border-transparent'}`}
                    style={{ background: bg.css }}
                  />
                ))}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer py-2">
              <input
                type="checkbox"
                checked={form.allowAnonymous}
                onChange={(e) => setForm({ ...form, allowAnonymous: e.target.checked })}
                className="accent-amber-400"
              />
              Allow Anonymous Replies
            </label>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:opacity-95 disabled:opacity-60"
          >
            {creating ? 'Creating Link...' : 'Create & Get Shareable Link'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading your message links...</div>
      ) : rooms.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
          <MessageSquare className="mx-auto h-9 w-9 text-amber-400" />
          <p className="font-serif text-xl font-bold">No Message Links Yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create your first link to collect messages, wishes, Q&amp;As, or private feedback directly.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3">
            {rooms.map((r) => {
              const selected = activeRoomId === r.id;
              const shareUrl = `${window.location.origin}/m/${r.slug}`;
              return (
                <div
                  key={r.id}
                  onClick={() => setActiveRoomId(r.id)}
                  className={`cursor-pointer rounded-2xl border p-4 transition space-y-2.5 ${
                    selected
                      ? 'border-amber-400 bg-amber-400/10'
                      : 'border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] hover:border-amber-400/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{r.title}</p>
                      <p className="text-[11px] font-mono text-amber-500 truncate">/m/{r.slug}</p>
                    </div>
                    {r.unreadCount > 0 && (
                      <span className="shrink-0 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        {r.unreadCount} new
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                    <span className="rounded-full bg-white/10 border border-white/10 px-2 py-0.5">
                      {r.visibilityMode.replace(/_/g, ' ')}
                    </span>
                    <span className="rounded-full bg-white/10 border border-white/10 px-2 py-0.5">
                      {r.responseCount} replies · {r.viewCount} opens
                    </span>
                    {r.locked && <span className="rounded-full bg-rose-500/20 text-rose-400 px-2 py-0.5">Paused</span>}
                    {r.expired && <span className="rounded-full bg-slate-500/20 text-slate-300 px-2 py-0.5">Expired</span>}
                    {r.hasPasscode && <span className="rounded-full bg-amber-400/20 text-amber-400 px-2 py-0.5">Locked</span>}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => copyLink(r.slug)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/10"
                    >
                      {copiedSlug === r.slug ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      {copiedSlug === r.slug ? 'Copied' : 'Copy'}
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`${r.title} — ${shareUrl}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-500 hover:bg-emerald-500/25"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={`/m/${r.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/10"
                    >
                      <ExternalLink className="h-3 w-3" /> Open
                    </a>
                    <button
                      type="button"
                      onClick={() => toggleLock(r)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/10"
                    >
                      {r.locked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                      {r.locked ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRoom(r.id)}
                      className="rounded-lg border border-rose-500/30 px-2 py-1 text-[11px] text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            {!detail ? (
              <div className="glass-panel rounded-3xl p-10 text-center text-sm text-slate-400">
                Select a message link on the left to view responses, reply, pin, or moderate.
              </div>
            ) : (
              <div className="glass-panel rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
                  <div>
                    <h2 className="font-serif text-xl font-bold">{detail.room.title}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {detail.entries.length} responses · Auto-refreshes every 12s
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadDetail(detail.room.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Refresh
                  </button>
                </div>

                {detail.entries.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    No responses yet. Share <span className="font-mono text-amber-400">/m/{detail.room.slug}</span> to start receiving messages!
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1 studio-scrollbar">
                    {detail.entries.map((entry) => (
                      <div
                        key={entry.id}
                        className={`rounded-2xl border p-4 space-y-2.5 ${
                          entry.pinned
                            ? 'border-amber-400/60 bg-amber-400/5'
                            : entry.hidden
                            ? 'border-slate-500/30 opacity-55'
                            : 'border-slate-200 dark:border-white/10 bg-white/40 dark:bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-base">{entry.emoji}</span>
                            <span className="font-bold">{entry.senderName}</span>
                            <span className="text-[10px] opacity-60">
                              {new Date(entry.createdAt).toLocaleString()}
                            </span>
                            {entry.pinned && <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">Pinned</span>}
                            {entry.hidden && <span className="rounded bg-slate-500/20 px-1.5 py-0.5 text-[10px] font-bold">Hidden</span>}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => toggleModerate(entry, { pinned: !entry.pinned })}
                              title="Pin response"
                              className={`rounded-lg p-1.5 hover:bg-white/10 ${entry.pinned ? 'text-amber-400' : 'text-slate-400'}`}
                            >
                              <Pin className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleModerate(entry, { hidden: !entry.hidden })}
                              title={entry.hidden ? 'Show publicly' : 'Hide from public wall'}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10"
                            >
                              {entry.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEntry(entry.id)}
                              title="Delete response"
                              className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="whitespace-pre-line text-sm leading-relaxed">{entry.message}</p>

                        {entry.creatorReply && (
                          <div className="rounded-xl border-l-2 border-amber-400 bg-amber-400/10 px-3 py-2 text-xs">
                            <span className="font-bold text-amber-500">Your reply: </span>
                            {entry.creatorReply}
                          </div>
                        )}

                        <div className="flex gap-2 pt-1">
                          <input
                            value={replyDrafts[entry.id] ?? ''}
                            onChange={(e) => setReplyDrafts({ ...replyDrafts, [entry.id]: e.target.value })}
                            placeholder={entry.creatorReply ? 'Update your reply...' : 'Reply (shown live on Two-Way Thread)...'}
                            className="flex-1 rounded-xl border border-slate-200 dark:border-white/15 bg-white/70 dark:bg-black/25 px-3 py-1.5 text-xs focus:border-amber-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={savingReplyId === entry.id}
                            onClick={() => handleReply(entry.id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-50"
                          >
                            <Send className="h-3 w-3" /> Reply
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
