import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Shield,
  Users,
  Sparkles,
  Film,
  Plus,
  Palette,
  Ban,
  CheckCircle2,
  Trash2,
  Eye,
  ExternalLink,
  Search,
  RefreshCw,
  AlertTriangle,
  Lock,
  Image as ImageIcon,
  MessageSquare,
  X,
  UserCheck,
  UserX,
} from 'lucide-react';
import { resolveMediaUrl, wishoraApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import {
  CARD_STYLE_OPTIONS,
  EMOTION_OPTIONS,
  FONT_OPTIONS,
  INTERACTIVE_PROP_OPTIONS,
  LAYOUT_OPTIONS,
  MOTIF_OPTIONS,
  PARTICLE_OPTIONS,
  PATTERN_OPTIONS,
  REVEAL_TYPES,
  SCENE_3D_OPTIONS,
} from '../../utils/themeUtils';

const LIFECYCLE_BADGE = {
  ACTIVE: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  SCHEDULED: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
  BLOCKED: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/35',
  OWNER_BLOCKED: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/35',
  DRAFT: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
  REVOKED: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  EXPIRED: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30',
};

const QUICK_BLOCK_REASONS = [
  'Inappropriate or unsafe content',
  'Spam or promotional abuse',
  'Harassment or harmful message',
  'Privacy or impersonation concern',
];

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return String(iso);
  }
}

export default function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('greetings'); // 'greetings' | 'users' | 'studio'

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [greetings, setGreetings] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [greetingStatus, setGreetingStatus] = useState('ACTIVE'); // ACTIVE | ALL | BLOCKED | DRAFT | INACTIVE
  const [greetingSearch, setGreetingSearch] = useState('');
  const [guestOnly, setGuestOnly] = useState(false);
  const [selectedUserFilter, setSelectedUserFilter] = useState(null); // { id, name, email } | null

  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL'); // ALL | ACTIVE | BLOCKED

  // Feedback banner
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Modals
  const [inspectGreeting, setInspectGreeting] = useState(null);
  const [blockModal, setBlockModal] = useState(null); // { type: 'greeting'|'user', item, mode: 'block'|'unblock' }
  const [blockReason, setBlockReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null); // greeting dto
  const [actionBusy, setActionBusy] = useState(false);

  // Studio forms
  const [newOccName, setNewOccName] = useState('');
  const [newOccCat, setNewOccCat] = useState('Celebration');
  const [themeForm, setThemeForm] = useState({
    occasionId: '',
    name: '',
    description: '',
    emotionTag: 'special',
    experienceType: 'INTERACTIVE',
    bg: '#120824',
    accent: '#fbbf24',
    secondary: '#ec4899',
    scene3d: 'aurora',
    motif: 'cake-sparkle',
    pattern: 'bokeh',
    cardStyle: 'royal-frame',
    layout: 'centered',
    particle: 'confetti',
    recommendedReveal: 'GIFT_BOX',
    interactiveProp: 'balloons',
    font: 'Playfair Display',
  });

  const isAdmin = user?.role === 'ADMIN';

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [ov, usrList, grList, jobList, occList] = await Promise.all([
        wishoraApi.adminOverview(),
        wishoraApi.adminUsers(),
        wishoraApi.adminGreetings({
          status: greetingStatus,
          ...(selectedUserFilter?.id ? { userId: selectedUserFilter.id } : {}),
          ...(guestOnly ? { guestOnly: true } : {}),
          ...(greetingSearch.trim() ? { q: greetingSearch.trim() } : {}),
        }),
        wishoraApi.adminJobs(),
        wishoraApi.getOccasions(),
      ]);
      setOverview(ov);
      setUsers(usrList);
      setGreetings(grList);
      setJobs(jobList);
      setOccasions(occList);
      if (occList.length > 0 && !themeForm.occasionId) {
        setThemeForm((f) => ({ ...f, occasionId: String(occList[0].id) }));
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Could not load admin console data.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, greetingStatus, selectedUserFilter, guestOnly, greetingSearch, themeForm.occasionId]);

  useEffect(() => {
    if (isAdmin) {
      loadData();
    }
  }, [isAdmin, loadData]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userStatusFilter === 'ACTIVE' && u.blocked) return false;
      if (userStatusFilter === 'BLOCKED' && !u.blocked) return false;
      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userStatusFilter]);

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  const showToast = (successText) => {
    setErrorMsg('');
    setMsg(successText);
    setTimeout(() => setMsg(''), 4500);
  };

  const openBlockModal = (type, item, mode) => {
    setBlockReason(mode === 'block' ? QUICK_BLOCK_REASONS[0] : '');
    setBlockModal({ type, item, mode });
  };

  const handleConfirmBlockAction = async (e) => {
    e.preventDefault();
    if (!blockModal) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      if (blockModal.type === 'greeting') {
        if (blockModal.mode === 'block') {
          const updated = await wishoraApi.adminBlockGreeting(blockModal.item.id, blockReason.trim());
          showToast(`Blocked greeting #${updated.id} (For ${updated.recipientName}). Its public link is now disabled.`);
          if (inspectGreeting?.id === updated.id) setInspectGreeting(updated);
        } else {
          const updated = await wishoraApi.adminUnblockGreeting(blockModal.item.id);
          showToast(`Unblocked greeting #${updated.id} (For ${updated.recipientName}).`);
          if (inspectGreeting?.id === updated.id) setInspectGreeting(updated);
        }
      } else if (blockModal.type === 'user') {
        if (blockModal.mode === 'block') {
          const updated = await wishoraApi.adminBlockUser(blockModal.item.id, blockReason.trim());
          showToast(`Suspended user ${updated.email}. Their login and public greetings are disabled.`);
        } else {
          const updated = await wishoraApi.adminUnblockUser(blockModal.item.id);
          showToast(`Restored access for ${updated.email}.`);
        }
      }
      setBlockModal(null);
      await loadData();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Moderation action failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmDeleteGreeting = async () => {
    if (!deleteTarget) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      await wishoraApi.adminDeleteGreeting(deleteTarget.id);
      showToast(`Permanently deleted greeting #${deleteTarget.id} (For ${deleteTarget.recipientName}) and its uploaded media.`);
      if (inspectGreeting?.id === deleteTarget.id) setInspectGreeting(null);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Could not delete greeting.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleViewUserGreetings = (u) => {
    setSelectedUserFilter({ id: u.id, name: u.name, email: u.email });
    setGuestOnly(false);
    setGreetingStatus('ALL');
    setActiveTab('greetings');
  };

  const handleCreateOccasion = async (e) => {
    e.preventDefault();
    if (!newOccName.trim()) return;
    const slug = newOccName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await wishoraApi.adminCreateOccasion({
      slug,
      name: newOccName.trim(),
      category: newOccCat,
      description: `Custom celebration themes for ${newOccName.trim()}.`,
    });
    setNewOccName('');
    showToast(`Created occasion "${newOccName.trim()}"!`);
    loadData();
  };

  const handleCreateTheme = async (e) => {
    e.preventDefault();
    if (!themeForm.name.trim() || !themeForm.occasionId) return;
    const slug = `${themeForm.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const configJson = JSON.stringify({
      bg: themeForm.bg,
      bgGradient: `radial-gradient(circle at 30% 20%, ${themeForm.secondary}44 0%, ${themeForm.bg} 70%)`,
      accent: themeForm.accent,
      secondary: themeForm.secondary,
      particle: themeForm.particle,
      scene3d: themeForm.scene3d,
      motif: themeForm.motif,
      pattern: themeForm.pattern,
      cardStyle: themeForm.cardStyle,
      layout: themeForm.layout,
      recommendedReveal: themeForm.recommendedReveal,
      interactiveProp: themeForm.interactiveProp,
      parallaxDepth: 'immersive',
      safeZoneMode: 'adaptive',
      font: themeForm.font,
    });
    await wishoraApi.adminCreateTheme({
      occasionId: Number(themeForm.occasionId),
      slug,
      name: themeForm.name.trim(),
      description: themeForm.description.trim() || `Unique bespoke theme for ${themeForm.name.trim()}.`,
      emotionTag: themeForm.emotionTag,
      experienceType: themeForm.experienceType,
      isPremium: false,
      priceInr: 0,
      configJson,
    });
    showToast(`Created unique theme "${themeForm.name.trim()}"!`);
    setThemeForm((f) => ({ ...f, name: '', description: '' }));
    loadData();
  };

  return (
    <div className="wishora-shell py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-amber-500">
            <Shield className="h-3.5 w-3.5" /> Exclusive Admin Safety Console
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold">WISHORA Moderation & Operations</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Signed in as <span className="font-semibold text-amber-500 dark:text-amber-300">{user.email}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/15 px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {msg && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Overview Stats */}
      {overview && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: 'Registered Users',
              val: overview.totalUsers,
              sub: `${overview.blockedUsers || 0} suspended`,
              icon: Users,
              accent: 'text-amber-400',
            },
            {
              label: 'Active Greetings',
              val: overview.activeGreetings ?? 0,
              sub: `of ${overview.totalGreetings} total`,
              icon: Sparkles,
              accent: 'text-emerald-400',
            },
            {
              label: 'Blocked Greetings',
              val: overview.blockedGreetings ?? 0,
              sub: 'safety takedowns',
              icon: Ban,
              accent: 'text-rose-400',
            },
            {
              label: 'Total Link Opens',
              val: overview.totalOpens ?? 0,
              sub: 'across shared links',
              icon: Eye,
              accent: 'text-sky-400',
            },
            {
              label: 'Catalog & Renders',
              val: `${overview.totalOccasions} / ${overview.totalThemes}`,
              sub: `${overview.totalJobs} video jobs`,
              icon: Palette,
              accent: 'text-fuchsia-400',
            },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="glass-panel rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{s.label}</span>
                  <Icon className={`h-4 w-4 ${s.accent}`} />
                </div>
                <p className="mt-2 font-display text-2xl sm:text-3xl font-bold">{s.val}</p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{s.sub}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
        {[
          { id: 'greetings', label: 'Active Greetings & Moderation', icon: Sparkles },
          { id: 'users', label: `All Users (${users.length})`, icon: Users },
          { id: 'studio', label: 'Studio & System', icon: Palette },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: GREETINGS MODERATION */}
      {activeTab === 'greetings' && (
        <div className="space-y-5">
          {/* Filters */}
          <div className="glass-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'ACTIVE', label: 'Active (Live)' },
                  { id: 'ALL', label: 'All Greetings' },
                  { id: 'BLOCKED', label: 'Blocked' },
                  { id: 'DRAFT', label: 'Drafts' },
                  { id: 'INACTIVE', label: 'Revoked / Expired' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setGreetingStatus(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      greetingStatus === f.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setGuestOnly((prev) => !prev);
                    setSelectedUserFilter(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    guestOnly
                      ? 'border-amber-400 bg-amber-400/15 text-amber-600 dark:text-amber-300'
                      : 'border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Guest Only
                </button>
              </div>

              <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={greetingSearch}
                  onChange={(e) => setGreetingSearch(e.target.value)}
                  placeholder="Search recipient, sender, email, slug..."
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 py-2 pl-9 pr-3 text-xs focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            {selectedUserFilter && (
              <div className="flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs">
                <span>
                  Showing greetings for <strong>{selectedUserFilter.name}</strong> ({selectedUserFilter.email})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedUserFilter(null)}
                  className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-300 hover:underline"
                >
                  <X className="h-3.5 w-3.5" /> Clear User Filter
                </button>
              </div>
            )}
          </div>

          {/* Greetings List */}
          {greetings.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No greetings match the current filter.
            </div>
          ) : (
            <div className="space-y-3">
              {greetings.map((g) => (
                <div
                  key={g.id}
                  className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-[11px] text-slate-400">#{g.id}</span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          LIFECYCLE_BADGE[g.lifecycleState] || LIFECYCLE_BADGE.DRAFT
                        }`}
                      >
                        {g.lifecycleState}
                      </span>
                      <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                        {g.occasionName}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {g.themeName} • {g.language}
                      </span>
                      {g.passwordProtected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                          <Lock className="h-3 w-3" /> Passcode
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="font-serif text-lg font-bold">
                        For {g.recipientName} <span className="font-normal text-sm text-slate-400">from {g.senderName}</span>
                      </h3>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Owner:{' '}
                        {g.isGuest ? (
                          <span className="rounded bg-slate-500/15 px-1.5 py-0.5 text-[11px]">Guest Creator</span>
                        ) : (
                          <>
                            <strong className="text-slate-700 dark:text-slate-200">{g.ownerName}</strong> ({g.ownerEmail})
                            {g.ownerBlocked && (
                              <span className="ml-1.5 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-400">
                                User Suspended
                              </span>
                            )}
                          </>
                        )}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{g.message}</p>

                    {g.blocked && g.blockedReason && (
                      <p className="text-xs text-rose-500 dark:text-rose-300">
                        <strong>Block reason:</strong> {g.blockedReason} ({formatDate(g.blockedAt)})
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5 text-amber-400" /> {g.openCount} opens
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ImageIcon className="h-3.5 w-3.5 text-sky-400" /> {g.mediaCount} media
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5 text-rose-400" /> {g.reactionCount} reactions • {g.rsvpCount} RSVPs
                      </span>
                      <span>Updated {formatDate(g.updatedAt)}</span>
                      {g.slug && !g.blocked && !g.ownerBlocked && !g.linkRevoked && (
                        <a
                          href={`/g/${g.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-amber-500 dark:text-amber-300 hover:underline"
                        >
                          /g/{g.slug} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Moderation Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setInspectGreeting(g)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
                    >
                      <Eye className="h-3.5 w-3.5" /> Inspect
                    </button>

                    {g.blocked ? (
                      <button
                        type="button"
                        onClick={() => openBlockModal('greeting', g, 'unblock')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Unblock
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openBlockModal('greeting', g, 'block')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-500/20"
                      >
                        <Ban className="h-3.5 w-3.5" /> Block
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(g)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: USERS */}
      {activeTab === 'users' && (
        <div className="space-y-5">
          <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'ALL', label: 'All Users' },
                { id: 'ACTIVE', label: 'Active Accounts' },
                { id: 'BLOCKED', label: 'Suspended' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserStatusFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    userStatusFilter === f.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user name or email..."
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 py-2 pl-9 pr-3 text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredUsers.map((u) => {
              const isSelfAdmin = u.role === 'ADMIN';
              return (
                <div
                  key={u.id}
                  className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">{u.name}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{u.email}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          isSelfAdmin
                            ? 'bg-amber-400/20 text-amber-500 dark:text-amber-300'
                            : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {u.role}
                      </span>
                      {u.blocked ? (
                        <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-500 dark:text-rose-300">
                          Suspended
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-300">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Active Greetings: <strong className="text-emerald-500 dark:text-emerald-300">{u.activeGreetings}</strong>
                      </span>
                      <span>Total Greetings: <strong>{u.totalGreetings}</strong></span>
                      <span>Blocked Greetings: <strong className="text-rose-400">{u.blockedGreetings}</strong></span>
                      <span>Joined: {formatDate(u.createdAt)}</span>
                      {u.lastLoginAt && <span>Last sign-in: {formatDate(u.lastLoginAt)}</span>}
                    </div>
                    {u.blocked && u.blockedReason && (
                      <p className="text-xs text-rose-500 dark:text-rose-300">
                        Suspension reason: {u.blockedReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleViewUserGreetings(u)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-400" /> View Greetings ({u.totalGreetings})
                    </button>

                    {!isSelfAdmin && (
                      u.blocked ? (
                        <button
                          type="button"
                          onClick={() => openBlockModal('user', u, 'unblock')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <UserCheck className="h-3.5 w-3.5" /> Unblock User
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openBlockModal('user', u, 'block')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
                        >
                          <UserX className="h-3.5 w-3.5" /> Suspend User
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: STUDIO & SYSTEM */}
      {activeTab === 'studio' && (
        <div className="space-y-8">
          {overview && (
            <div className="glass-panel rounded-2xl p-5">
              <h2 className="text-sm font-semibold mb-3">Active Integration Modes</h2>
              <div className="flex flex-wrap gap-2">
                {Object.entries(overview.integrationModes || {}).map(([k, v]) => (
                  <span key={k} className="rounded-full border border-slate-200 dark:border-white/15 bg-slate-100 dark:bg-white/5 px-3 py-1 text-xs">
                    <strong className="uppercase">{k}:</strong> <span className="text-amber-500 dark:text-amber-300">{String(v)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Add Occasion */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="font-serif text-xl font-bold">Add Database-Driven Occasion</h2>
              <form onSubmit={handleCreateOccasion} className="space-y-3">
                <div className="flex flex-wrap gap-3">
                  <input
                    value={newOccName}
                    onChange={(e) => setNewOccName(e.target.value)}
                    placeholder="Occasion Name (e.g., Retirement, Rakhi)"
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2 text-sm"
                  />
                  <input
                    value={newOccCat}
                    onChange={(e) => setNewOccCat(e.target.value)}
                    placeholder="Category"
                    className="w-40 rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
                >
                  <Plus className="h-4 w-4" /> Add Occasion ({occasions.length} active)
                </button>
              </form>
            </div>

            {/* Add Unique Theme */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="font-serif text-xl font-bold flex items-center gap-2">
                <Palette className="h-5 w-5 text-amber-400" /> Publish New Unique Theme
              </h2>
              <form onSubmit={handleCreateTheme} className="grid gap-3 sm:grid-cols-2">
                <select
                  value={themeForm.occasionId}
                  onChange={(e) => setThemeForm({ ...themeForm, occasionId: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {occasions.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
                <input
                  value={themeForm.name}
                  onChange={(e) => setThemeForm({ ...themeForm, name: e.target.value })}
                  placeholder="Theme Name (e.g., Monsoon Magic)"
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
                />
                <input
                  value={themeForm.description}
                  onChange={(e) => setThemeForm({ ...themeForm, description: e.target.value })}
                  placeholder="Visual description..."
                  className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
                />
                <select
                  value={themeForm.scene3d}
                  onChange={(e) => setThemeForm({ ...themeForm, scene3d: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {SCENE_3D_OPTIONS.map((s) => <option key={s.id} value={s.id}>3D: {s.label}</option>)}
                </select>
                <select
                  value={themeForm.motif}
                  onChange={(e) => setThemeForm({ ...themeForm, motif: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {MOTIF_OPTIONS.map((m) => <option key={m.id} value={m.id}>Motif: {m.label}</option>)}
                </select>
                <select
                  value={themeForm.cardStyle}
                  onChange={(e) => setThemeForm({ ...themeForm, cardStyle: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {CARD_STYLE_OPTIONS.map((c) => <option key={c.id} value={c.id}>Frame: {c.label}</option>)}
                </select>
                <select
                  value={themeForm.layout}
                  onChange={(e) => setThemeForm({ ...themeForm, layout: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {LAYOUT_OPTIONS.map((l) => <option key={l.id} value={l.id}>Layout: {l.label}</option>)}
                </select>
                <select
                  value={themeForm.pattern}
                  onChange={(e) => setThemeForm({ ...themeForm, pattern: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {PATTERN_OPTIONS.map((p) => <option key={p.id} value={p.id}>Pattern: {p.label}</option>)}
                </select>
                <select
                  value={themeForm.recommendedReveal}
                  onChange={(e) => setThemeForm({ ...themeForm, recommendedReveal: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {REVEAL_TYPES.map((r) => <option key={r.id} value={r.id}>Reveal: {r.label}</option>)}
                </select>
                <select
                  value={themeForm.particle}
                  onChange={(e) => setThemeForm({ ...themeForm, particle: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {PARTICLE_OPTIONS.map((p) => <option key={p.id} value={p.id}>Particles: {p.label}</option>)}
                </select>
                <select
                  value={themeForm.emotionTag}
                  onChange={(e) => setThemeForm({ ...themeForm, emotionTag: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {EMOTION_OPTIONS.map((em) => <option key={em.id} value={em.id}>Mood: {em.label}</option>)}
                </select>
                <select
                  value={themeForm.font}
                  onChange={(e) => setThemeForm({ ...themeForm, font: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <select
                  value={themeForm.interactiveProp}
                  onChange={(e) => setThemeForm({ ...themeForm, interactiveProp: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {INTERACTIVE_PROP_OPTIONS.map((ip) => <option key={ip.id} value={ip.id}>Decor: {ip.label}</option>)}
                </select>
                <div className="flex items-center gap-2">
                  <input type="color" value={themeForm.bg} onChange={(e) => setThemeForm({ ...themeForm, bg: e.target.value })} className="h-7 w-9 bg-transparent" title="Background" />
                  <input type="color" value={themeForm.accent} onChange={(e) => setThemeForm({ ...themeForm, accent: e.target.value })} className="h-7 w-9 bg-transparent" title="Accent" />
                  <input type="color" value={themeForm.secondary} onChange={(e) => setThemeForm({ ...themeForm, secondary: e.target.value })} className="h-7 w-9 bg-transparent" title="Secondary" />
                </div>
                <button
                  type="submit"
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
                >
                  <Plus className="h-4 w-4" /> Create Theme
                </button>
              </form>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <h2 className="font-serif text-xl font-bold mb-4 flex items-center gap-2">
              <Film className="h-5 w-5 text-amber-400" /> Recent Video Generation Jobs
            </h2>
            {jobs.length === 0 ? (
              <p className="text-xs text-slate-400">No video render jobs queued yet.</p>
            ) : (
              <div className="space-y-2.5">
                {jobs.map((j) => (
                  <div key={j.jobUuid} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 p-3 text-xs">
                    <div>
                      <p className="font-semibold">Greeting #{j.greetingId} • {j.jobType}</p>
                      <p className="text-slate-400">{j.stageMessage}</p>
                    </div>
                    <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 font-semibold text-amber-500 dark:text-amber-300">
                      {j.status} ({j.progress}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* INSPECT GREETING MODAL */}
      {inspectGreeting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#171324] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-slate-400">Greeting #{inspectGreeting.id}</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      LIFECYCLE_BADGE[inspectGreeting.lifecycleState] || LIFECYCLE_BADGE.DRAFT
                    }`}
                  >
                    {inspectGreeting.lifecycleState}
                  </span>
                </div>
                <h2 className="mt-1 font-serif text-2xl font-bold">
                  For {inspectGreeting.recipientName} <span className="text-base font-normal text-slate-400">from {inspectGreeting.senderName}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Owner: {inspectGreeting.isGuest ? 'Guest Creator' : `${inspectGreeting.ownerName} (${inspectGreeting.ownerEmail})`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectGreeting(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Main Greeting Message</p>
                <p className="mt-1.5 text-sm whitespace-pre-wrap">{inspectGreeting.message}</p>
              </div>

              {inspectGreeting.secretMessage && (
                <div className="rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-500">Secret / Reveal Note</p>
                  <p className="mt-1.5 text-sm whitespace-pre-wrap">{inspectGreeting.secretMessage}</p>
                </div>
              )}

              {inspectGreeting.media && inspectGreeting.media.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-400">
                    Attached Media ({inspectGreeting.media.length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {inspectGreeting.media.map((m, idx) => (
                      <div key={m.id || idx} className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-black/20">
                        {m.mediaType === 'VIDEO' ? (
                          <video src={resolveMediaUrl(m.mediaUrl)} controls className="h-28 w-full object-cover" />
                        ) : (
                          <img
                            src={resolveMediaUrl(m.mediaUrl)}
                            alt={m.caption || 'Greeting attachment'}
                            className="h-28 w-full object-cover"
                          />
                        )}
                        {m.caption && <p className="truncate px-2 py-1 text-[11px] text-slate-400">{m.caption}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {inspectGreeting.blocked && (
                <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-600 dark:text-rose-300 space-y-1">
                  <p className="font-bold">Safety Block Active</p>
                  <p>Reason: {inspectGreeting.blockedReason || 'Blocked by administrator'}</p>
                  <p>Blocked at: {formatDate(inspectGreeting.blockedAt)}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-white/10 pt-4">
              {inspectGreeting.slug && !inspectGreeting.blocked && !inspectGreeting.ownerBlocked && !inspectGreeting.linkRevoked ? (
                <a
                  href={`/g/${inspectGreeting.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-500 dark:text-amber-300 hover:underline"
                >
                  Open Public Greeting (/g/{inspectGreeting.slug}) <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="text-xs text-slate-400">Public link unavailable</span>
              )}

              <div className="flex items-center gap-2">
                {inspectGreeting.blocked ? (
                  <button
                    type="button"
                    onClick={() => openBlockModal('greeting', inspectGreeting, 'unblock')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Unblock Greeting
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openBlockModal('greeting', inspectGreeting, 'block')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
                  >
                    <Ban className="h-3.5 w-3.5" /> Block Greeting
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(inspectGreeting)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BLOCK / UNBLOCK CONFIRM MODAL */}
      {blockModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmBlockAction}
            className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#171324] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-bold">
                  {blockModal.mode === 'block'
                    ? blockModal.type === 'greeting'
                      ? 'Block Greeting for Safety'
                      : 'Suspend User Account'
                    : blockModal.type === 'greeting'
                    ? 'Unblock Greeting'
                    : 'Restore User Account'}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {blockModal.type === 'greeting'
                    ? `Greeting #${blockModal.item.id} (For ${blockModal.item.recipientName})`
                    : `${blockModal.item.name} (${blockModal.item.email})`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBlockModal(null)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {blockModal.mode === 'block' ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {blockModal.type === 'greeting'
                    ? 'Blocking immediately disables the public greeting link and prevents the creator from editing or republishing it.'
                    : 'Suspending signs this user out immediately and disables public access to their greetings.'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_BLOCK_REASONS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBlockReason(preset)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] transition ${
                        blockReason === preset
                          ? 'border-amber-400 bg-amber-400/15 text-amber-600 dark:text-amber-300'
                          : 'border-slate-200 dark:border-white/15 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Safety Reason</label>
                  <input
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Reason shown for moderation record..."
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {blockModal.type === 'greeting'
                  ? 'This will remove the safety block and restore the greeting.'
                  : 'This will lift the suspension and allow the user to sign in again.'}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBlockModal(null)}
                className="rounded-xl border border-slate-200 dark:border-white/15 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className={`rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60 ${
                  blockModal.mode === 'block' ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500'
                }`}
              >
                {actionBusy
                  ? 'Updating...'
                  : blockModal.mode === 'block'
                  ? 'Confirm Block'
                  : 'Confirm Unblock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE GREETING CONFIRM MODAL */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-rose-500/35 bg-white dark:bg-[#171324] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-serif text-xl font-bold">Delete Greeting Permanently?</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Greeting #{deleteTarget.id} (For {deleteTarget.recipientName} from {deleteTarget.senderName}) and all
                  uploaded photos, audio, reactions, RSVPs, and share links will be permanently erased. This cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 dark:border-white/15 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleConfirmDeleteGreeting}
                className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {actionBusy ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
