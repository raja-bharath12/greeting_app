import { useEffect, useState } from 'react';
import { Shield, Users, Sparkles, Film, Plus, Palette } from 'lucide-react';
import { wishoraApi } from '../../services/api';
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

export default function AdminPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [users, setUsers] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [newOccName, setNewOccName] = useState('');
  const [newOccCat, setNewOccCat] = useState('Celebration');
  const [msg, setMsg] = useState('');

  // Create Unique Theme Form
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

  const loadAll = () => {
    wishoraApi.adminOverview().then(setOverview).catch(() => {});
    wishoraApi.adminJobs().then(setJobs).catch(() => {});
    wishoraApi.adminUsers().then(setUsers).catch(() => {});
    wishoraApi.getOccasions().then((list) => {
      setOccasions(list);
      if (list.length > 0 && !themeForm.occasionId) {
        setThemeForm((f) => ({ ...f, occasionId: String(list[0].id) }));
      }
    }).catch(() => {});
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') loadAll();
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Shield className="mx-auto h-10 w-10 text-rose-400" />
        <h1 className="mt-4 font-serif text-3xl font-bold">Admin Access Required</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Please sign in with an Administrator account (e.g., admin@wishora.com) to access platform controls.
        </p>
      </div>
    );
  }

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
    setMsg(`Created occasion "${newOccName}"!`);
    loadAll();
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
    setMsg(`Created unique theme "${themeForm.name}"!`);
    setThemeForm((f) => ({ ...f, name: '', description: '' }));
    loadAll();
  };

  return (
    <div className="wishora-shell py-8 sm:py-12 space-y-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">Role-Based Admin Console</p>
        <h1 className="mt-1 font-serif text-3xl font-bold">WISHORA Platform Operations</h1>
      </div>

      {msg && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {msg}
        </div>
      )}

      {overview && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Users', val: overview.totalUsers, icon: Users },
              { label: 'Greetings', val: overview.totalGreetings, icon: Sparkles },
              { label: 'Occasions', val: overview.totalOccasions, icon: Sparkles },
              { label: 'Themes', val: overview.totalThemes, icon: Palette },
              { label: 'Render Jobs', val: overview.totalJobs, icon: Film },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{s.label}</span>
                    <Icon className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-2 font-display text-3xl font-bold">{s.val}</p>
                </div>
              );
            })}
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-sm font-semibold mb-3">Active Integration Modes</h2>
            <div className="flex flex-wrap gap-2">
              {Object.entries(overview.integrationModes || {}).map(([k, v]) => (
                <span key={k} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs">
                  <strong className="uppercase">{k}:</strong> <span className="text-amber-300">{String(v)}</span>
                </span>
              ))}
            </div>
          </div>
        </>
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
                className="flex-1 min-w-[200px] rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm"
              />
              <input
                value={newOccCat}
                onChange={(e) => setNewOccCat(e.target.value)}
                placeholder="Category"
                className="w-40 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm"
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
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {occasions.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
            <input
              value={themeForm.name}
              onChange={(e) => setThemeForm({ ...themeForm, name: e.target.value })}
              placeholder="Theme Name (e.g., Monsoon Magic)"
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs"
            />
            <input
              value={themeForm.description}
              onChange={(e) => setThemeForm({ ...themeForm, description: e.target.value })}
              placeholder="Visual description..."
              className="sm:col-span-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs"
            />
            <select
              value={themeForm.scene3d}
              onChange={(e) => setThemeForm({ ...themeForm, scene3d: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {SCENE_3D_OPTIONS.map((s) => <option key={s.id} value={s.id}>3D: {s.label}</option>)}
            </select>
            <select
              value={themeForm.motif}
              onChange={(e) => setThemeForm({ ...themeForm, motif: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {MOTIF_OPTIONS.map((m) => <option key={m.id} value={m.id}>Motif: {m.label}</option>)}
            </select>
            <select
              value={themeForm.cardStyle}
              onChange={(e) => setThemeForm({ ...themeForm, cardStyle: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {CARD_STYLE_OPTIONS.map((c) => <option key={c.id} value={c.id}>Frame: {c.label}</option>)}
            </select>
            <select
              value={themeForm.layout}
              onChange={(e) => setThemeForm({ ...themeForm, layout: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {LAYOUT_OPTIONS.map((l) => <option key={l.id} value={l.id}>Layout: {l.label}</option>)}
            </select>
            <select
              value={themeForm.pattern}
              onChange={(e) => setThemeForm({ ...themeForm, pattern: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {PATTERN_OPTIONS.map((p) => <option key={p.id} value={p.id}>Pattern: {p.label}</option>)}
            </select>
            <select
              value={themeForm.recommendedReveal}
              onChange={(e) => setThemeForm({ ...themeForm, recommendedReveal: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {REVEAL_TYPES.map((r) => <option key={r.id} value={r.id}>Reveal: {r.label}</option>)}
            </select>
            <select
              value={themeForm.particle}
              onChange={(e) => setThemeForm({ ...themeForm, particle: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {PARTICLE_OPTIONS.map((p) => <option key={p.id} value={p.id}>Particles: {p.label}</option>)}
            </select>
            <select
              value={themeForm.emotionTag}
              onChange={(e) => setThemeForm({ ...themeForm, emotionTag: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {EMOTION_OPTIONS.map((em) => <option key={em.id} value={em.id}>Mood: {em.label}</option>)}
            </select>
            <select
              value={themeForm.font}
              onChange={(e) => setThemeForm({ ...themeForm, font: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
            >
              {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            <select
              value={themeForm.interactiveProp}
              onChange={(e) => setThemeForm({ ...themeForm, interactiveProp: e.target.value })}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs"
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

      {/* Jobs & Payments */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-3xl p-6">
          <h2 className="font-serif text-xl font-bold mb-4">Recent Video Generation Jobs</h2>
          {jobs.length === 0 ? (
            <p className="text-xs text-slate-400">No video render jobs queued yet.</p>
          ) : (
            <div className="space-y-2.5">
              {jobs.map((j) => (
                <div key={j.jobUuid} className="flex items-center justify-between rounded-xl border border-white/10 p-3 text-xs">
                  <div>
                    <p className="font-semibold">Greeting #{j.greetingId} • {j.jobType}</p>
                    <p className="text-slate-400">{j.stageMessage}</p>
                  </div>
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 font-semibold text-amber-300">
                    {j.status} ({j.progress}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <h2 className="font-serif text-xl font-bold mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-amber-400" /> Registered Creators
          </h2>
          <p className="text-xs text-slate-400 mb-3">Registered users: {users.length}</p>
          <div className="space-y-2">
            {users.slice(0, 6).map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-xl border border-white/10 p-2.5 text-xs">
                <span>{u.name} ({u.email})</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5">{u.role}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
