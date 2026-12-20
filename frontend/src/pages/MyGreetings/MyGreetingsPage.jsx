import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Eye, EyeOff, ExternalLink, Trash2, Edit3, Ban, Plus, Sparkles, MessageCircleHeart, Copy, Check,
  Users, Bell, Download, Search, QrCode, CopyPlus, Share2, X, Clock, Lock, Unlock, Loader2
} from 'lucide-react';
import { wishoraApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';
import { useNotifications } from '../../contexts/NotificationContext';
import DownloadKeepsakeModal from '../../components/GreetingEditor/DownloadKeepsakeModal';

function buildDraftFromGreeting(g, { asDuplicate = false } = {}) {
  return {
    ...(asDuplicate ? { id: null } : { id: g.id }),
    occasionId: g.occasionId,
    occasionSlug: g.occasionSlug || '',
    occasionName: g.occasionName,
    customOccasionName: '',
    themeId: g.themeId,
    themeName: g.themeName,
    themeConfigJson: g.themeConfigJson,
    customThemeConfigJson: g.customThemeConfigJson || '',
    musicId: g.musicId,
    musicTitle: g.musicTitle,
    musicAudioUrl: g.musicAudioUrl,
    customMusicUrl: g.customMusicUrl || '',
    customMusicTitle: g.customMusicTitle || '',
    musicStartSec: g.musicStartSec ?? 0,
    musicDurationSec: g.musicDurationSec ?? 30,
    voiceId: g.voiceId || 'en-IN-female',
    voiceAudioUrl: g.voiceAudioUrl || '',
    customVoiceUrl: g.customVoiceUrl || '',
    voiceNarrationEnabled: Boolean(g.voiceNarrationEnabled),
    recipientName: asDuplicate ? '' : g.recipientName,
    senderName: g.senderName,
    relationship: g.relationship,
    tone: g.tone,
    language: g.language,
    emotion: g.emotion,
    message: g.message,
    secretMessage: g.secretMessage || '',
    surpriseRevealType: g.surpriseRevealType,
    experienceType: g.experienceType,
    media: g.media || [],
    chaptersJson: g.chaptersJson || '[]',
    stickersJson: g.stickersJson || '[]',
    eventConfigJson: g.eventConfigJson || '',
    giftConfigJson: g.giftConfigJson || '',
    scheduledAt: g.scheduledAt ? new Date(new Date(g.scheduledAt).getTime() - new Date(g.scheduledAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '',
    closeMode: !asDuplicate && g.sharedLink?.expiresAt ? 'exact' : 'never',
    customCloseAt: !asDuplicate && g.sharedLink?.expiresAt
      ? new Date(new Date(g.sharedLink.expiresAt).getTime() - new Date(g.sharedLink.expiresAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      : '',
    maxUnlockedStep: 5,
    changedSteps: {
      1: true,
      2: asDuplicate ? false : Boolean(g.recipientName && g.message),
      3: Boolean(g.customThemeConfigJson || (g.stickersJson && g.stickersJson !== '[]')),
      4: Boolean(g.media && g.media.length > 0),
      5: Boolean(g.customMusicUrl || g.musicAudioUrl || g.customVoiceUrl || g.voiceAudioUrl),
    },
  };
}

export default function MyGreetingsPage() {
  const { user } = useAuth();
  const { updateDraft, resetDraft, resetDraftWith } = useGreetingDraft();
  const { items: notificationItems, unreadCount, openInbox, lastLiveEventAt } = useNotifications();
  const [greetings, setGreetings] = useState([]);
  const [recentLinks, setRecentLinks] = useState([]);
  const [copiedSlug, setCopiedSlug] = useState('');
  const [downloadGreeting, setDownloadGreeting] = useState(null);
  const [expandedOpensId, setExpandedOpensId] = useState(null);
  const [pwdEditId, setPwdEditId] = useState(null);
  const [pwdInput, setPwdInput] = useState('');
  const [pwdShow, setPwdShow] = useState(false);
  const [pwdBusyId, setPwdBusyId] = useState(null);
  const [pwdError, setPwdError] = useState('');

  const handleToggleLinkPassword = async (g, enable) => {
    if (enable && !pwdInput.trim()) {
      setPwdError('Enter a password to enable protection.');
      return;
    }
    setPwdBusyId(g.id);
    setPwdError('');
    try {
      const updated = await wishoraApi.updateLinkPassword(g.id, {
        enabled: enable,
        password: enable ? pwdInput.trim() : '',
      });
      setGreetings((prev) => prev.map((item) => (item.id === g.id ? updated : item)));
      setPwdEditId(null);
      setPwdInput('');
    } catch (err) {
      setPwdError(err?.response?.data?.message || 'Could not update link password.');
    } finally {
      setPwdBusyId(null);
    }
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [qrModal, setQrModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    wishoraApi
      .getMyGreetings()
      .then(setGreetings)
      .catch(() => setGreetings([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('wishora_recent_links') || '[]');
      setRecentLinks(Array.isArray(saved) ? saved : []);
    } catch {
      setRecentLinks([]);
    }
    if (user) load();
    else setLoading(false);
  }, [user]);

  useEffect(() => {
    if (user && lastLiveEventAt > 0) {
      wishoraApi.getMyGreetings().then(setGreetings).catch(() => {});
    }
  }, [user, lastLiveEventAt]);

  const copyShareUrl = async (slug) => {
    const url = `${window.location.origin}/g/${slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(''), 2000);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 space-y-10">
        <div className="text-center">
          <Sparkles className="mx-auto h-10 w-10 text-amber-400" />
          <h1 className="mt-4 font-serif text-3xl font-bold">Your Shared Greeting Links</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Sign in to sync greetings across devices and view live recipient open counts, or copy links you created in this browser below.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/auth" className="rounded-xl bg-amber-400 px-6 py-2.5 text-xs font-bold text-slate-950">
              Sign In / Register
            </Link>
            <Link to="/customize" className="rounded-xl border border-white/15 px-6 py-2.5 text-xs font-semibold">
              Create New Greeting
            </Link>
          </div>
        </div>

        {recentLinks.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-serif text-xl font-bold">Recently Published in This Browser</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {recentLinks.map((item) => (
                <div key={item.slug} className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">For {item.recipientName}</p>
                    <p className="text-xs text-slate-400 truncate">
                      {item.occasionName} • {item.themeName}
                    </p>
                    <p className="mt-1 text-xs text-amber-400 truncate">/g/{item.slug}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyShareUrl(item.slug)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950"
                    >
                      {copiedSlug === item.slug ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedSlug === item.slug ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDownloadGreeting(item)}
                      className="rounded-xl border border-white/15 p-2 hover:bg-white/10"
                      title="Download offline keepsake"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <Link
                      to={`/g/${item.slug}`}
                      target="_blank"
                      className="rounded-xl border border-white/15 p-2 hover:bg-white/10"
                      title="Open link"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <DownloadKeepsakeModal
          open={Boolean(downloadGreeting)}
          onClose={() => setDownloadGreeting(null)}
          greeting={downloadGreeting}
        />
      </div>
    );
  }

  const filteredGreetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return greetings.filter((g) => {
      const isScheduled = Boolean(g.scheduledAt) && new Date(g.scheduledAt) > new Date();
      if (statusFilter === 'PUBLISHED' && (g.blocked || g.status !== 'PUBLISHED')) return false;
      if (statusFilter === 'DRAFT' && (g.blocked || g.status !== 'DRAFT')) return false;
      if (statusFilter === 'SCHEDULED' && (g.blocked || !isScheduled)) return false;
      if (statusFilter === 'BLOCKED' && !g.blocked) return false;
      if (!q) return true;
      return (
        (g.recipientName || '').toLowerCase().includes(q) ||
        (g.occasionName || '').toLowerCase().includes(q) ||
        (g.themeName || '').toLowerCase().includes(q) ||
        (g.message || '').toLowerCase().includes(q) ||
        (g.sharedLink?.slug || '').toLowerCase().includes(q)
      );
    });
  }, [greetings, searchQuery, statusFilter]);

  const totalOpens = useMemo(
    () => greetings.reduce((sum, g) => sum + (g.sharedLink?.openCount || 0), 0),
    [greetings]
  );

  const analyticsSummary = useMemo(() => {
    const uniqueNames = new Set();
    let totalReplies = 0;
    let totalPublished = 0;
    let repliedLinks = 0;
    for (const g of greetings) {
      if (g.status === 'PUBLISHED') totalPublished += 1;
      const replies = Array.isArray(g.reactions) ? g.reactions.length : 0;
      totalReplies += replies;
      if (replies > 0) repliedLinks += 1;
      if (Array.isArray(g.opens)) {
        g.opens.forEach((o) => {
          if (o?.viewerName) uniqueNames.add(String(o.viewerName).trim().toLowerCase());
        });
      }
    }
    const replyRate = totalPublished > 0 ? Math.round((repliedLinks / totalPublished) * 100) : 0;
    return { uniqueViewers: uniqueNames.size, totalReplies, totalPublished, replyRate };
  }, [greetings]);

  const openQrForGreeting = async (g) => {
    if (!g?.sharedLink?.slug) return;
    const shareUrl = `${window.location.origin}/g/${g.sharedLink.slug}`;
    try {
      const dataUrl = await QRCode.toDataURL(shareUrl, { width: 280, margin: 2 });
      setQrModal({
        recipientName: g.recipientName,
        occasionName: g.occasionName,
        slug: g.sharedLink.slug,
        shareUrl,
        dataUrl,
      });
    } catch {
      // Ignore QR error
    }
  };

  const handleEdit = (g) => {
    updateDraft(buildDraftFromGreeting(g, { asDuplicate: false }));
    navigate('/customize');
  };

  const handleDuplicate = (g) => {
    resetDraftWith(buildDraftFromGreeting(g, { asDuplicate: true }), { step: 2, unlockStep: 5 });
    navigate('/customize?step=2');
  };

  const handleDelete = async (id) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    setConfirmDeleteId(null);
    await wishoraApi.deleteGreeting(id);
    load();
  };

  const handleRevoke = async (id) => {
    await wishoraApi.revokeGreeting(id);
    load();
  };

  return (
    <div className="wishora-shell py-8 sm:py-12 space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">
            Personal Studio Dashboard
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold">My Greetings</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openInbox(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2.5 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-400/20 transition"
          >
            <Bell className="h-4 w-4" />
            Replies Inbox
            {unreadCount > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>
          <Link
            to="/account"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-4 py-2.5 text-xs font-semibold hover:bg-white/10"
          >
            Account Settings
          </Link>
          <Link
            to="/occasions"
            onClick={() => resetDraft()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950"
          >
            <Plus className="h-4 w-4" /> Create New Greeting
          </Link>
        </div>
      </div>

      {!loading && greetings.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Published Links', value: analyticsSummary.totalPublished },
            { label: 'Total Opens', value: totalOpens },
            { label: 'Unique Viewers', value: analyticsSummary.uniqueViewers },
            { label: 'Replies (Rate)', value: `${analyticsSummary.totalReplies} (${analyticsSummary.replyRate}%)` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] px-4 py-3"
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {stat.label}
              </p>
              <p className="mt-1 font-serif text-xl sm:text-2xl font-bold text-amber-500 dark:text-amber-300">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {!loading && greetings.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL', label: `All (${greetings.length})` },
              { id: 'PUBLISHED', label: 'Published' },
              { id: 'DRAFT', label: 'Drafts' },
              { id: 'SCHEDULED', label: 'Scheduled' },
              ...(greetings.some((g) => g.blocked) ? [{ id: 'BLOCKED', label: 'Blocked' }] : []),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  statusFilter === tab.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <span className="ml-1 hidden md:inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/15 px-2.5 py-1 text-[11px] text-slate-400">
              <Eye className="h-3 w-3 text-amber-400" /> {totalOpens} total opens
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, occasion, slug..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 pl-8 pr-8 py-2 text-xs focus:border-amber-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-white/5" />)}
        </div>
      ) : greetings.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You haven&apos;t created any greetings yet. Start crafting your first surprise!
          </p>
          <Link
            to="/occasions"
            onClick={() => resetDraft()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950"
          >
            <Plus className="h-4 w-4" /> Craft First Greeting
          </Link>
        </div>
      ) : filteredGreetings.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No greetings match your current filter or search.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('ALL');
            }}
            className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold hover:bg-white/10"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGreetings.map((g) => {
            const unreadForCard = notificationItems.filter((n) => n.greetingId === g.id && !n.seenBySender).length;
            const isScheduledFuture = Boolean(g.scheduledAt) && new Date(g.scheduledAt) > new Date();
            return (
            <div key={g.id} className="glass-panel rounded-3xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 font-semibold text-amber-400">
                    {g.occasionName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {unreadForCard > 0 && (
                      <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        {unreadForCard} new
                      </span>
                    )}
                    {isScheduledFuture && (
                      <span
                        title={`Unlocks ${new Date(g.scheduledAt).toLocaleString()}`}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-400"
                      >
                        <Clock className="h-2.5 w-2.5" /> Scheduled
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        g.blocked
                          ? 'bg-rose-500/15 text-rose-500 dark:text-rose-300'
                          : g.status === 'PUBLISHED'
                          ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-300'
                          : 'bg-white/10'
                      }`}
                    >
                      {g.blocked ? 'BLOCKED' : g.status}
                    </span>
                  </div>
                </div>
                <h3 className="mt-3 font-serif text-xl font-bold">For {g.recipientName}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Theme: {g.themeName} • {g.experienceType}
                  {g.customThemeConfigJson && ' • Custom Remix'}
                </p>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{g.message}</p>

                {g.blocked && (
                  <div className="mt-3 rounded-xl border border-rose-500/35 bg-rose-500/10 p-2.5 text-xs text-rose-500 dark:text-rose-300">
                    <p className="font-semibold">Blocked by Administrator</p>
                    {g.blockedReason && <p className="mt-0.5 opacity-90">{g.blockedReason}</p>}
                  </div>
                )}

                {g.reactions && g.reactions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openInbox(g.id)}
                    className="mt-3 w-full text-left rounded-xl border border-rose-400/25 bg-rose-500/10 p-2.5 text-xs space-y-1 hover:bg-rose-500/15 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1 font-semibold text-rose-500 dark:text-rose-300">
                        <MessageCircleHeart className="h-3.5 w-3.5" /> {g.reactions.length} Recipient Reaction(s)
                      </p>
                      <span className="text-[11px] font-semibold text-amber-500 dark:text-amber-300">View all →</span>
                    </div>
                    <p className="truncate opacity-85">
                      {g.reactions[0].emoji} {g.reactions[0].reactorName}: {g.reactions[0].replyMessage || 'Sent a reaction'}
                    </p>
                  </button>
                )}

                {g.rsvps && g.rsvps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openInbox(g.id)}
                    className="mt-2 w-full text-left rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-2.5 text-xs space-y-1 hover:bg-emerald-500/15 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-300">
                        <Users className="h-3.5 w-3.5" />{' '}
                        {g.rsvps.filter((r) => r.attending === 'YES').reduce((s, r) => s + (r.guestCount || 1), 0)}{' '}
                        Confirmed Guest(s) ({g.rsvps.length} RSVPs)
                      </p>
                      <span className="text-[11px] font-semibold text-amber-500 dark:text-amber-300">View all →</span>
                    </div>
                    <p className="truncate opacity-85">
                      Latest: {g.rsvps[0].guestName} ({g.rsvps[0].attending})
                    </p>
                  </button>
                )}
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-200 dark:border-white/10 pt-4">
                {g.sharedLink && !g.blocked && (
                  <div className="space-y-2">
                    {(g.sharedLink.expiresAt || g.sharedLink.expireAfterOpenMinutes) && (
                      <div className="flex flex-wrap gap-1.5 text-[10px]">
                        {g.sharedLink.expiresAt && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 font-medium text-rose-400">
                            <Clock className="h-2.5 w-2.5" /> Closes {new Date(g.sharedLink.expiresAt).toLocaleString()}
                          </span>
                        )}
                        {g.sharedLink.expireAfterOpenMinutes && (
                          <span className="rounded-full bg-amber-400/10 px-2 py-0.5 font-medium text-amber-400">
                            {g.sharedLink.expireAfterOpenMinutes >= 1440
                              ? `${Math.round(g.sharedLink.expireAfterOpenMinutes / 1440)}d`
                              : g.sharedLink.expireAfterOpenMinutes >= 60
                              ? `${Math.round(g.sharedLink.expireAfterOpenMinutes / 60)}h`
                              : `${g.sharedLink.expireAfterOpenMinutes}m`}{' '}
                            post-open expiry
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <button
                        type="button"
                        onClick={() => setExpandedOpensId((prev) => (prev === g.id ? null : g.id))}
                        className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-2.5 py-1 font-medium text-amber-500 dark:text-amber-300 hover:bg-amber-400/20 transition"
                        title="See who opened this link"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{g.sharedLink.openCount} opens</span>
                        <span className="text-[10px] opacity-80">
                          • {expandedOpensId === g.id ? 'Hide viewers' : 'Who opened'}
                        </span>
                      </button>
                      {g.sharedLink.revoked ? (
                        <span className="text-rose-400">Link Revoked</span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => copyShareUrl(g.sharedLink.slug)}
                            className="inline-flex items-center gap-1 text-slate-300 hover:text-amber-300"
                            title="Copy share link"
                          >
                            {copiedSlug === g.sharedLink.slug ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                            {copiedSlug === g.sharedLink.slug ? 'Copied' : 'Copy'}
                          </button>
                          <Link to={`/g/${g.sharedLink.slug}`} target="_blank" className="inline-flex items-center gap-1 text-amber-400 hover:underline">
                            /g/{g.sharedLink.slug} <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      )}
                    </div>

                    {expandedOpensId === g.id && (
                      <div className="rounded-xl border border-amber-400/25 bg-amber-400/5 p-2.5 text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-amber-500 dark:text-amber-300">
                            Opened By ({Array.isArray(g.opens) ? g.opens.length : 0})
                          </span>
                          <button
                            type="button"
                            onClick={() => openInbox(g.id)}
                            className="text-[11px] font-semibold text-amber-400 hover:underline"
                          >
                            Full Activity →
                          </button>
                        </div>
                        {Array.isArray(g.opens) && g.opens.length > 0 ? (
                          <div className="max-h-32 space-y-1 overflow-y-auto pr-1">
                            {g.opens.map((o) => (
                              <div key={o.id} className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                                <span className="font-semibold truncate">{o.viewerName}</span>
                                <span className="shrink-0 text-[10px] text-slate-400">
                                  {new Date(o.openedAt).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            No named viewers yet — viewers are recorded when they enter their name to unwrap your link.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                  {!g.blocked && g.sharedLink && !g.sharedLink.revoked && (
                    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          {g.sharedLink.passwordProtected ? (
                            <Lock className="h-3 w-3 text-amber-400" />
                          ) : (
                            <Unlock className="h-3 w-3 text-emerald-400" />
                          )}
                          {g.sharedLink.passwordProtected ? 'Password On' : 'Password Off'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {g.sharedLink.passwordProtected && pwdEditId !== g.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setPwdError('');
                                setPwdInput('');
                                setPwdEditId(g.id);
                              }}
                              className="rounded-md border border-slate-300 dark:border-white/15 px-2 py-0.5 text-[10px] font-semibold hover:bg-white/10"
                            >
                              Change
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={pwdBusyId === g.id}
                            onClick={() => {
                              setPwdError('');
                              if (g.sharedLink.passwordProtected) {
                                handleToggleLinkPassword(g, false);
                              } else {
                                setPwdInput('');
                                setPwdEditId((cur) => (cur === g.id ? null : g.id));
                              }
                            }}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                              g.sharedLink.passwordProtected
                                ? 'bg-amber-400 text-slate-950 hover:opacity-90'
                                : 'border border-amber-400/50 bg-amber-400/15 text-amber-500 dark:text-amber-300 hover:bg-amber-400/25'
                            }`}
                          >
                            {pwdBusyId === g.id && <Loader2 className="h-2.5 w-2.5 animate-spin" />}
                            {g.sharedLink.passwordProtected ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </div>

                      {pwdEditId === g.id && (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <div className="relative flex-1">
                              <input
                                type={pwdShow ? 'text' : 'password'}
                                value={pwdInput}
                                onChange={(e) => setPwdInput(e.target.value)}
                                placeholder="Enter password"
                                className="w-full rounded-lg border border-amber-400/40 bg-white dark:bg-black/40 px-2.5 py-1 pr-7 text-[11px] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => setPwdShow((s) => !s)}
                                aria-label={pwdShow ? 'Hide password' : 'Show password'}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
                              >
                                {pwdShow ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                              </button>
                            </div>
                            <button
                              type="button"
                              disabled={pwdBusyId === g.id}
                              onClick={() => handleToggleLinkPassword(g, true)}
                              className="rounded-lg bg-amber-400 px-2.5 py-1 text-[10px] font-bold text-slate-950"
                            >
                              Save
                            </button>
                          </div>
                          {pwdError && <p className="text-[10px] text-rose-400">{pwdError}</p>}
                        </div>
                      )}
                    </div>
                  )}

                  {!g.blocked && g.sharedLink && !g.sharedLink.revoked && (
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `Hey ${g.recipientName}, I crafted a special ${g.occasionName || 'celebration'} greeting for you! Open it here: ${window.location.origin}/share/${g.sharedLink.slug}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 px-3 py-1.5 text-[11px] font-semibold text-emerald-500 dark:text-emerald-300 hover:bg-emerald-500/25 transition"
                      >
                        <Share2 className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                      <button
                        type="button"
                        onClick={() => openQrForGreeting(g)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-3 py-1.5 text-[11px] font-semibold hover:bg-white/10 transition"
                      >
                        <QrCode className="h-3.5 w-3.5 text-amber-400" /> QR Code
                      </button>
                    </div>
                  )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openInbox(g.id)}
                    className="rounded-xl border border-amber-400/30 px-2.5 py-2 text-xs font-semibold text-amber-500 dark:text-amber-300 hover:bg-amber-400/10"
                    title="Open replies & RSVPs for this greeting"
                  >
                    <Bell className="h-3.5 w-3.5" />
                  </button>
                  {!g.blocked && (
                    <button
                      type="button"
                      onClick={() => setDownloadGreeting(g)}
                      className="rounded-xl border border-emerald-500/35 p-2 text-emerald-500 dark:text-emerald-300 hover:bg-emerald-500/10"
                      title="Download offline keepsake (.html, .mp4, .pdf, .png)"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {!g.blocked && (
                    <button
                      type="button"
                      onClick={() => handleEdit(g)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-white/15 py-2 text-xs font-semibold hover:bg-white/10"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                  )}
                  {!g.blocked && (
                    <button
                      type="button"
                      onClick={() => handleDuplicate(g)}
                      className="rounded-xl border border-slate-200 dark:border-white/15 p-2 hover:bg-white/10"
                      title="Reuse design as a new greeting for someone else"
                    >
                      <CopyPlus className="h-3.5 w-3.5 text-amber-400" />
                    </button>
                  )}
                  {!g.blocked && g.sharedLink && !g.sharedLink.revoked && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(g.id)}
                      className="rounded-xl border border-amber-400/30 p-2 text-amber-400 hover:bg-amber-400/10"
                      title="Revoke share link"
                    >
                      <Ban className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {confirmDeleteId === g.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(g.id)}
                        className="rounded-xl bg-rose-500 px-2.5 py-2 text-[11px] font-bold text-white hover:bg-rose-600"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-xl border border-white/15 px-2 py-2 text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDelete(g.id)}
                      className={`rounded-xl border border-rose-500/30 p-2 text-rose-400 hover:bg-rose-500/10 ${g.blocked ? 'flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold' : ''}`}
                      title="Delete greeting"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {g.blocked && <span>Delete Blocked Greeting</span>}
                    </button>
                  )}
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      <DownloadKeepsakeModal
        open={Boolean(downloadGreeting)}
        onClose={() => setDownloadGreeting(null)}
        greeting={downloadGreeting}
        preferOwnerEndpoint
      />

      {qrModal && (
        <div
          onClick={() => setQrModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl border border-white/15 bg-slate-950 p-6 text-center text-white shadow-2xl space-y-4"
          >
            <button
              type="button"
              onClick={() => setQrModal(null)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <div>
              <p className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
                {qrModal.occasionName}
              </p>
              <h3 className="mt-1 font-serif text-xl font-bold">For {qrModal.recipientName}</h3>
            </div>
            <div className="mx-auto inline-block rounded-2xl bg-white p-3">
              <img src={qrModal.dataUrl} alt="Greeting QR" className="h-44 w-44" />
            </div>
            <p className="text-xs text-slate-400 truncate">{qrModal.shareUrl}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => copyShareUrl(qrModal.slug)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 py-2 text-xs font-semibold hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedSlug === qrModal.slug ? 'Copied!' : 'Copy Link'}
              </button>
              <a
                href={qrModal.dataUrl}
                download={`wishora-qr-${qrModal.slug}.png`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 text-xs font-bold text-slate-950"
              >
                <Download className="h-3.5 w-3.5" /> Save QR
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
