import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ExternalLink,
  Eye,
  Filter,
  MessageCircleHeart,
  Radio,
  Users,
  X,
} from 'lucide-react';
import { useNotifications } from '../../contexts/NotificationContext';
import { useAuth } from '../../contexts/AuthContext';

function formatRelativeTime(isoString) {
  if (!isoString) return 'Just now';
  const date = new Date(isoString);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}

export default function NotificationCenter() {
  const { user } = useAuth();
  const location = useLocation();
  const {
    items,
    unreadCount,
    loading,
    streamConnected,
    modalOpen,
    activeGreetingId,
    setActiveGreetingId,
    openInbox,
    closeInbox,
    markAllRead,
    markItemRead,
    justOpenedEventIds = [],
    toastNotification,
    dismissToast,
  } = useNotifications();

  const [tab, setTab] = useState('ALL');
  const isRecipientView = location.pathname.startsWith('/g/');

  const scopedItems = useMemo(() => {
    if (!activeGreetingId) return items;
    return items.filter((item) => item.greetingId === activeGreetingId);
  }, [items, activeGreetingId]);

  const filteredItems = useMemo(() => {
    if (tab === 'ALL') return scopedItems;
    return scopedItems.filter((item) => item.type === tab);
  }, [scopedItems, tab]);

  const reactionCount = useMemo(
    () => scopedItems.filter((i) => i.type === 'REACTION').length,
    [scopedItems]
  );
  const rsvpCount = useMemo(
    () => scopedItems.filter((i) => i.type === 'RSVP').length,
    [scopedItems]
  );
  const openCount = useMemo(
    () => scopedItems.filter((i) => i.type === 'OPEN').length,
    [scopedItems]
  );
  const scopedUnreadCount = useMemo(
    () => scopedItems.filter((i) => !i.seenBySender).length,
    [scopedItems]
  );

  const activeGreetingMeta = useMemo(() => {
    if (!activeGreetingId) return null;
    const match = items.find((i) => i.greetingId === activeGreetingId);
    if (!match) return { recipientName: 'Selected Greeting', occasionName: '' };
    return { recipientName: match.recipientName, occasionName: match.occasionName };
  }, [activeGreetingId, items]);

  if (!user) return null;

  return (
    <>
      {toastNotification && !isRecipientView && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[70] w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-amber-400/40 bg-slate-950/95 p-4 text-white shadow-2xl backdrop-blur-xl animate-[fadeIn_0.2s_ease-out]"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-xl">
              {toastNotification.emoji || '💌'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  {toastNotification.type === 'RSVP'
                    ? 'Live RSVP Update'
                    : toastNotification.type === 'OPEN'
                    ? 'Link Opened'
                    : 'Live Reaction'}
                </p>
                <button
                  type="button"
                  onClick={dismissToast}
                  aria-label="Dismiss notification"
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-0.5 text-sm font-semibold text-white truncate">
                {toastNotification.senderName || toastNotification.recipientName}
                {toastNotification.type === 'RSVP' && (
                  <span className="ml-1.5 text-xs font-medium text-emerald-300">
                    ({toastNotification.attending} · {toastNotification.guestCount || 1})
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-xs text-slate-300 line-clamp-2">
                {toastNotification.message || `Reacted to "For ${toastNotification.recipientName}"`}
              </p>
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-400 truncate">For {toastNotification.recipientName}</span>
                <button
                  type="button"
                  onClick={() => openInbox(toastNotification.greetingId)}
                  className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 font-bold text-slate-950 hover:bg-amber-300 transition"
                >
                  Open Inbox
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-3 sm:p-5 backdrop-blur-sm"
          onClick={closeInbox}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Replies and RSVPs Inbox"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-wishora-ink text-slate-900 dark:text-white shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-rose-500 text-slate-950">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-lg sm:text-xl font-bold">Replies &amp; RSVPs Inbox</h2>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Radio className={`h-3 w-3 ${streamConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
                    {streamConnected ? 'Live stream active — new replies appear instantly' : 'Syncing automatically'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {scopedUnreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllRead(activeGreetingId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-400/25 transition"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    {activeGreetingId ? 'Mark card read' : 'Mark all read'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeInbox}
                  aria-label="Close inbox"
                  className="rounded-xl border border-slate-200 dark:border-white/10 p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 px-5 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'ALL', label: `All (${scopedItems.length})` },
                  { key: 'REACTION', label: `Reactions & Notes (${reactionCount})` },
                  { key: 'RSVP', label: `RSVPs (${rsvpCount})` },
                  { key: 'OPEN', label: `Opens (${openCount})` },
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      tab === t.key
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {activeGreetingId && (
                <button
                  type="button"
                  onClick={() => setActiveGreetingId(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-600 dark:text-amber-300 hover:bg-amber-400/20"
                >
                  <Filter className="h-3 w-3" />
                  For {activeGreetingMeta?.recipientName}
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {loading && items.length === 0 ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, idx) => (
                    <div key={idx} className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />
                  ))}
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/15 py-12 px-4 text-center">
                  <MessageCircleHeart className="mx-auto h-9 w-9 text-amber-400/70" />
                  <p className="mt-3 text-sm font-semibold">No replies here yet</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    When someone opens your card, reacts, writes a thank-you note, or sends an RSVP, it will arrive here in real time.
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const isRsvp = item.type === 'RSVP';
                  const isOpen = item.type === 'OPEN';
                  const isHighlighted = !item.seenBySender || justOpenedEventIds.includes(item.eventId);
                  return (
                    <div
                      key={item.eventId}
                      onClick={() => {
                        if (!item.seenBySender) {
                          markItemRead(item.eventId);
                        }
                      }}
                      className={`rounded-2xl border p-4 transition ${
                        isHighlighted
                          ? 'border-amber-400/50 bg-amber-400/10'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-white/10 text-xl shadow-sm">
                          {item.emoji || (isRsvp ? '✅' : isOpen ? '👀' : '❤️')}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold">
                                {item.senderName || item.recipientName || 'Guest'}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  isRsvp
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                    : isOpen
                                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                                }`}
                              >
                                {isRsvp ? (
                                  <>
                                    <Users className="h-3 w-3" />
                                    RSVP · {item.attending} ({item.guestCount || 1})
                                  </>
                                ) : isOpen ? (
                                  <>
                                    <Eye className="h-3 w-3" />
                                    Opened Link
                                  </>
                                ) : (
                                  <>
                                    <MessageCircleHeart className="h-3 w-3" />
                                    Reaction
                                  </>
                                )}
                              </span>
                              {isHighlighted && (
                                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-950">
                                  New
                                </span>
                              )}
                            </div>

                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            On <span className="font-medium text-slate-700 dark:text-slate-200">For {item.recipientName}</span>
                            {item.occasionName ? ` · ${item.occasionName}` : ''}
                          </p>

                          {item.message ? (
                            <p className="mt-2.5 whitespace-pre-wrap break-words rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/80 dark:bg-black/20 px-3 py-2 text-sm leading-relaxed">
                              {item.message}
                            </p>
                          ) : isOpen ? (
                            <p className="mt-1.5 text-xs italic text-slate-500 dark:text-slate-400">
                              Entered their name and opened your shared greeting link.
                            </p>
                          ) : (
                            <p className="mt-1.5 text-xs italic text-slate-500 dark:text-slate-400">
                              Sent {item.emoji || 'a reaction'} without a written note.
                            </p>
                          )}

                          {item.slug && (
                            <div className="mt-2.5 flex items-center justify-end gap-3 text-xs">
                              <Link
                                to={`/g/${item.slug}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-300 hover:underline"
                              >
                                View Greeting (/g/{item.slug}) <ExternalLink className="h-3 w-3" />
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 dark:border-white/10 px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
              <span>Showing {filteredItems.length} of {items.length} total response(s)</span>
              <Link
                to="/my-greetings"
                onClick={closeInbox}
                className="font-semibold text-amber-600 dark:text-amber-300 hover:underline"
              >
                Go to My Greetings →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
