import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, ExternalLink, Trash2, Edit3, Ban, Plus, Sparkles, MessageCircleHeart, Copy, Check, Users, Bell, Download } from 'lucide-react';
import { wishoraApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';
import { useNotifications } from '../../contexts/NotificationContext';
import DownloadKeepsakeModal from '../../components/GreetingEditor/DownloadKeepsakeModal';

export default function MyGreetingsPage() {
  const { user } = useAuth();
  const { updateDraft, resetDraft } = useGreetingDraft();
  const { items: notificationItems, unreadCount, openInbox, lastLiveEventAt } = useNotifications();
  const [greetings, setGreetings] = useState([]);
  const [recentLinks, setRecentLinks] = useState([]);
  const [copiedSlug, setCopiedSlug] = useState('');
  const [downloadGreeting, setDownloadGreeting] = useState(null);
  const [expandedOpensId, setExpandedOpensId] = useState(null);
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

  const handleEdit = (g) => {
    updateDraft({
      id: g.id,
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
      recipientName: g.recipientName,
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
      maxUnlockedStep: 7,
      changedSteps: {
        1: true,
        2: Boolean(g.customThemeConfigJson || (g.stickersJson && g.stickersJson !== '[]')),
        3: Boolean(g.recipientName && g.senderName),
        4: Boolean(g.message && g.message.trim()),
        5: Boolean(g.media && g.media.length > 0),
        6: Boolean(g.customMusicUrl || g.musicAudioUrl || g.customVoiceUrl || g.voiceAudioUrl),
        7: Boolean(g.status === 'PUBLISHED' || g.scheduledAt),
      },
    });
    navigate('/customize');
  };

  const handleDelete = async (id) => {
    await wishoraApi.deleteGreeting(id);
    load();
  };

  const handleRevoke = async (id) => {
    await wishoraApi.revokeGreeting(id);
    load();
  };

  return (
    <div className="wishora-shell py-8 sm:py-12 space-y-8">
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

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-white/5" />)}
        </div>
      ) : greetings.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You haven&apos;t created any greetings yet. Start crafting your first surprise!
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {greetings.map((g) => {
            const unreadForCard = notificationItems.filter((n) => n.greetingId === g.id && !n.seenBySender).length;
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
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        g.blocked
                          ? 'bg-rose-500/15 text-rose-500 dark:text-rose-300'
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

                <div className="flex items-center gap-2">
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
                  <button
                    type="button"
                    onClick={() => handleDelete(g.id)}
                    className={`rounded-xl border border-rose-500/30 p-2 text-rose-400 hover:bg-rose-500/10 ${g.blocked ? 'flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold' : ''}`}
                    title="Delete greeting"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {g.blocked && <span>Delete Blocked Greeting</span>}
                  </button>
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
    </div>
  );
}
