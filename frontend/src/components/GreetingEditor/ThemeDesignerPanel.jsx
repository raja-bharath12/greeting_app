import { useEffect, useState } from 'react';
import {
  RotateCcw, Palette, Box, Layers, Sparkles, Type, ShieldCheck, Move3d, Gauge, Sun, Images, Check, ChevronDown
} from 'lucide-react';
import {
  ATMOSPHERE_GLOW_OPTIONS,
  ATMOSPHERE_SPEED_OPTIONS,
  CARD_STYLE_OPTIONS,
  FONT_OPTIONS,
  INTERACTIVE_PROP_OPTIONS,
  LAYOUT_OPTIONS,
  MOTIF_OPTIONS,
  OCCASION_RECOMMENDED_SCENES,
  PALETTE_PRESETS,
  PARALLAX_OPTIONS,
  PARTICLE_OPTIONS,
  PATTERN_OPTIONS,
  PHOTO_LAYOUT_THEMES,
  PHOTO_MOTION_OPTIONS,
  PHOTO_MOTION_SPEEDS,
  SAFE_ZONE_OPTIONS,
  SCENE_3D_OPTIONS,
  parseThemeConfig,
} from '../../utils/themeUtils';

const SCENE_PREVIEWS = {
  'white-blizzard': { bg: 'linear-gradient(135deg,#cbd5e1,#f8fafc)', emoji: '🌨️', accent: '#ffffff' },
  'grand-christmas-forest': { bg: 'linear-gradient(135deg,#022c22,#0f766e,#e2e8f0)', emoji: '🌲', accent: '#fde047' },
  'living-flame': { bg: 'linear-gradient(135deg,#450a0a,#ea580c,#fde047)', emoji: '🔥', accent: '#fb923c' },
  'water-flow': { bg: 'linear-gradient(135deg,#0c4a6e,#06b6d4,#bae6fd)', emoji: '🌊', accent: '#7dd3fc' },
  'lightning-storm': { bg: 'linear-gradient(135deg,#0f172a,#334155,#38bdf8)', emoji: '⚡', accent: '#bae6fd' },
  'golden-spark-waterfall': { bg: 'linear-gradient(135deg,#1c1917,#b45309,#fde047)', emoji: '✨', accent: '#fde047' },
  'firefly-meadow': { bg: 'linear-gradient(135deg,#022c22,#14532d,#a3e635)', emoji: '🪲', accent: '#bef264' },
  'underwater-bubbles': { bg: 'linear-gradient(135deg,#083344,#0891b2,#67e8f9)', emoji: '🫧', accent: '#a5f3fc' },
  'golden-sunbeams': { bg: 'linear-gradient(135deg,#451a03,#ca8a04,#fef08a)', emoji: '☀️', accent: '#fef08a' },
  'cherry-blossom-wind': { bg: 'linear-gradient(135deg,#831843,#f472b6,#fce7f3)', emoji: '🌺', accent: '#fbcfe8' },
  'lava-lamp-aura': { bg: 'linear-gradient(135deg,#581c87,#ec4899,#fb923c)', emoji: '🫧', accent: '#f472b6' },
  'autumn-leaves': { bg: 'linear-gradient(135deg,#431407,#c2410c,#f59e0b)', emoji: '🍂', accent: '#fb923c' },
  snowfall: { bg: 'linear-gradient(135deg,#0f172a,#1e3a8a)', emoji: '❄️', accent: '#bae6fd' },
  fireworks: { bg: 'linear-gradient(135deg,#09090b,#312e81)', emoji: '🎆', accent: '#fde047' },
  'holi-gulal': { bg: 'linear-gradient(135deg,#ec4899,#facc15,#06b6d4)', emoji: '🎨', accent: '#f472b6' },
  'christmas-tree': { bg: 'linear-gradient(135deg,#022c22,#065f46)', emoji: '🎄', accent: '#4ade80' },
  'santa-sleigh': { bg: 'linear-gradient(135deg,#081024,#1e3a8a)', emoji: '🛷', accent: '#fde047' },
  lanterns: { bg: 'linear-gradient(135deg,#451a03,#9a3412)', emoji: '🏮', accent: '#fdba74' },
  'floating-lotus': { bg: 'linear-gradient(135deg,#3b0764,#9a3412)', emoji: '🪷', accent: '#fde047' },
  confetti: { bg: 'linear-gradient(135deg,#1e1b4b,#be185d)', emoji: '🎉', accent: '#fbbf24' },
  petals: { bg: 'linear-gradient(135deg,#4c0519,#9f1239)', emoji: '🌸', accent: '#fda4af' },
  hearts: { bg: 'linear-gradient(135deg,#3b0712,#be123c)', emoji: '💖', accent: '#fb7185' },
  'bokeh-orbs': { bg: 'linear-gradient(135deg,#18181b,#581c87)', emoji: '✨', accent: '#e9d5ff' },
  rain: { bg: 'linear-gradient(135deg,#0c192c,#164e63)', emoji: '🌧️', accent: '#7dd3fc' },
  aurora: { bg: 'linear-gradient(135deg,#042f2e,#0f766e,#312e81)', emoji: '🌌', accent: '#5eead4' },
  'meteor-shower': { bg: 'linear-gradient(135deg,#020617,#1e1b4b)', emoji: '🌠', accent: '#93c5fd' },
  galaxy: { bg: 'linear-gradient(135deg,#050214,#312e81,#0f172a)', emoji: '🌀', accent: '#a78bfa' },
  constellation: { bg: 'linear-gradient(135deg,#070b24,#1e3a8a)', emoji: '⭐', accent: '#fde68a' },
  rings: { bg: 'linear-gradient(135deg,#1c1917,#78350f)', emoji: '💫', accent: '#fbbf24' },
  'crystal-prisms': { bg: 'linear-gradient(135deg,#0f172a,#0e7490)', emoji: '💎', accent: '#67e8f9' },
};

const SCENE_TABS = [
  { id: 'recommended', label: 'Best Match' },
  { id: 'all', label: 'All (30)' },
  { id: 'festive', label: 'Fire & Festive' },
  { id: 'nature', label: 'Snow & Water' },
  { id: 'romantic', label: 'Warm & Silk' },
  { id: 'sky', label: 'Night Sky' },
];

export default function ThemeDesignerPanel({
  baseConfigJson,
  customConfigJson,
  onChangeCustomConfig,
  onReset,
  easyMode = false,
  occasionSlug = '',
}) {
  const effectiveCfg = parseThemeConfig(customConfigJson || baseConfigJson);
  const [showAdvanced, setShowAdvanced] = useState(!easyMode);
  const [confirmReset, setConfirmReset] = useState(false);
  const [sceneTab, setSceneTab] = useState('recommended');

  useEffect(() => {
    setShowAdvanced(!easyMode);
  }, [easyMode]);

  const patchCfg = (patch) => {
    const next = { ...effectiveCfg, ...patch };
    onChangeCustomConfig(JSON.stringify(next));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold">Theme Style &amp; Atmosphere</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Personalize colors, 3D backdrop mood, typography, and framing.
          </p>
        </div>
        {customConfigJson && (
          confirmReset ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onReset();
                }}
                className="rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-600"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-slate-200 dark:border-white/15 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/10"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restore Defaults
            </button>
          )
        )}
      </div>

      {/* Essential 1: Palette Moods & Custom Pickers */}
      <div className="space-y-3 rounded-2xl border border-slate-200 dark:border-white/10 p-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
          <Palette className="h-3.5 w-3.5" /> 1. Color Palette &amp; Backdrop
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PALETTE_PRESETS.map((p) => {
            const norm = (v = '') => String(v).trim().toLowerCase();
            const isSelected =
              norm(effectiveCfg.bg) === norm(p.bg) &&
              norm(effectiveCfg.accent) === norm(p.accent) &&
              norm(effectiveCfg.secondary) === norm(p.secondary);
            return (
              <button
                key={p.name}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  patchCfg({
                    bg: p.bg,
                    bgGradient: p.bgGradient,
                    accent: p.accent,
                    secondary: p.secondary,
                  })
                }
                className={`flex items-center justify-between gap-2 rounded-xl border p-2 text-left text-[11px] font-medium transition ${
                  isSelected
                    ? 'border-amber-400 bg-amber-400/15 text-amber-600 dark:text-amber-300 ring-1 ring-amber-400/40'
                    : 'border-slate-200 dark:border-white/10 hover:border-amber-400'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={`h-5 w-5 shrink-0 rounded-full border ${
                      isSelected ? 'border-amber-300 ring-2 ring-amber-400/40' : 'border-white/25'
                    }`}
                    style={{ background: p.bgGradient }}
                  />
                  <span className="truncate">{p.name}</span>
                </span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2">
          <label className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 dark:border-white/10 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs">
            <span>Background</span>
            <input
              type="color"
              value={effectiveCfg.bg}
              onChange={(e) => patchCfg({ bg: e.target.value, bgGradient: e.target.value })}
              className="h-6 w-8 cursor-pointer rounded bg-transparent"
            />
          </label>
          <label className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 dark:border-white/10 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs">
            <span>Primary Accent</span>
            <input
              type="color"
              value={effectiveCfg.accent}
              onChange={(e) => patchCfg({ accent: e.target.value })}
              className="h-6 w-8 cursor-pointer rounded bg-transparent"
            />
          </label>
          <label className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 dark:border-white/10 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs">
            <span>Secondary Glow</span>
            <input
              type="color"
              value={effectiveCfg.secondary}
              onChange={(e) => patchCfg({ secondary: e.target.value })}
              className="h-6 w-8 cursor-pointer rounded bg-transparent"
            />
          </label>
        </div>
      </div>

      {/* Essential 2: Visual 3D Atmosphere Picker (Smart recommendations + mini previews!) */}
      <div className="space-y-3.5 rounded-2xl border border-indigo-400/25 bg-indigo-500/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
              <Box className="h-3.5 w-3.5" /> 2. Choose Living Atmosphere Effect
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Pick a realistic moving sky/weather effect — watch it live in the preview on the right.
            </p>
          </div>
          <span className="rounded-full bg-amber-400/15 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-bold text-amber-500 dark:text-amber-300">
            Active: {SCENE_3D_OPTIONS.find((s) => s.id === effectiveCfg.scene3d)?.label || effectiveCfg.scene3d}
          </span>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {SCENE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSceneTab(tab.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                sceneTab === tab.id
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'border border-slate-200 dark:border-white/15 hover:border-amber-400/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Visual Mini-Preview Cards */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {(() => {
            const recIds = OCCASION_RECOMMENDED_SCENES[occasionSlug] || ['fireworks', 'snowfall', 'holi-gulal', 'lanterns', 'petals', 'aurora'];
            const list =
              sceneTab === 'recommended'
                ? recIds
                    .map((id) => SCENE_3D_OPTIONS.find((s) => s.id === id))
                    .filter(Boolean)
                : sceneTab === 'all'
                ? SCENE_3D_OPTIONS
                : SCENE_3D_OPTIONS.filter((s) => s.category === sceneTab);
            return list.map((sc) => {
              const visual = SCENE_PREVIEWS[sc.id] || SCENE_PREVIEWS.aurora;
              const isActive = effectiveCfg.scene3d === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => patchCfg({ scene3d: sc.id })}
                  className={`group overflow-hidden rounded-2xl border text-left transition ${
                    isActive
                      ? 'border-amber-400 ring-2 ring-amber-400/45 shadow-md'
                      : 'border-slate-200 dark:border-white/10 hover:border-amber-400/60'
                  }`}
                >
                  <div
                    className="relative flex h-12 items-center justify-between px-3 overflow-hidden"
                    style={{ background: visual.bg }}
                  >
                    <span className="text-xl drop-shadow">{visual.emoji}</span>
                    {isActive ? (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : (
                      <span
                        className="h-2.5 w-2.5 rounded-full opacity-75"
                        style={{ background: visual.accent, boxShadow: `0 0 10px ${visual.accent}` }}
                      />
                    )}
                  </div>
                  <div className="bg-white/75 dark:bg-slate-950/60 px-2.5 py-2">
                    <p className={`text-[11px] font-bold leading-tight truncate ${isActive ? 'text-amber-500 dark:text-amber-300' : ''}`}>
                      {sc.label}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {sc.desc || sc.tag}
                    </p>
                  </div>
                </button>
              );
            });
          })()}
        </div>
      </div>

      {/* Essential 3: Frame, Layout & Typography */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
            <Layers className="h-3.5 w-3.5" /> Card Frame Style
          </div>
          <div className="grid grid-cols-2 gap-2">
            {CARD_STYLE_OPTIONS.map((cs) => (
              <button
                key={cs.id}
                type="button"
                onClick={() => patchCfg({ cardStyle: cs.id })}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  effectiveCfg.cardStyle === cs.id
                    ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                    : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                }`}
              >
                {cs.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
              <Layers className="h-3.5 w-3.5" /> Composition Layout
            </div>
            <div className="grid grid-cols-2 gap-2">
              {LAYOUT_OPTIONS.map((ly) => (
                <button
                  key={ly.id}
                  type="button"
                  onClick={() => patchCfg({ layout: ly.id })}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    effectiveCfg.layout === ly.id
                      ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                      : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                  }`}
                >
                  {ly.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Type className="h-3.5 w-3.5 text-amber-400" /> Display Typography
            </label>
            <select
              value={effectiveCfg.font}
              onChange={(e) => patchCfg({ font: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Collapsible Advanced Visual, 3D & Motion Controls */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/40 dark:bg-white/[0.02]">
        <button
          type="button"
          onClick={() => setShowAdvanced((s) => !s)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        >
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Advanced 3D, Parallax, Tactile Decor &amp; Particle Controls
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Optional fine-tuning for motion speed, safe-zones, motifs, and textures
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-amber-400 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
          />
        </button>

        {showAdvanced && (
          <div className="space-y-5 border-t border-slate-200/80 dark:border-white/10 p-4">
            {/* Interactive Props */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
                <Sparkles className="h-3.5 w-3.5" /> Interactive Tactile Decor
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {INTERACTIVE_PROP_OPTIONS.map((prop) => (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => patchCfg({ interactiveProp: prop.id })}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      effectiveCfg.interactiveProp === prop.id
                        ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                        : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                    }`}
                  >
                    <div className="text-xs font-semibold">{prop.label}</div>
                    <div className="mt-0.5 text-[10px] opacity-75 leading-snug">{prop.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 3D Motion Pace & Glow */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <Gauge className="h-3.5 w-3.5 text-amber-400" /> 3D Motion Pace
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {ATMOSPHERE_SPEED_OPTIONS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => patchCfg({ atmosphereSpeed: sp.id })}
                      className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        (effectiveCfg.atmosphereSpeed || 'balanced') === sp.id
                          ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                          : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <Sun className="h-3.5 w-3.5 text-amber-400" /> 3D Luminous Glow
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {ATMOSPHERE_GLOW_OPTIONS.map((gl) => (
                    <button
                      key={gl.id}
                      type="button"
                      onClick={() => patchCfg({ atmosphereGlow: gl.id })}
                      className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        (effectiveCfg.atmosphereGlow || 'studio') === gl.id
                          ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                          : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                      }`}
                    >
                      {gl.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Parallax Depth & Smart Text Safe-Zone */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
                  <Move3d className="h-3.5 w-3.5" /> Multi-Layer Parallax Depth
                </div>
                <div className="grid gap-2">
                  {PARALLAX_OPTIONS.map((px) => (
                    <button
                      key={px.id}
                      type="button"
                      onClick={() => patchCfg({ parallaxDepth: px.id })}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        effectiveCfg.parallaxDepth === px.id
                          ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                          : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                      }`}
                    >
                      {px.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
                  <ShieldCheck className="h-3.5 w-3.5" /> Smart Text Safe-Zone
                </div>
                <div className="grid gap-2">
                  {SAFE_ZONE_OPTIONS.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => patchCfg({ safeZoneMode: sz.id })}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        effectiveCfg.safeZoneMode === sz.id
                          ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                          : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Motif, Pattern, Particle & Density */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Artwork Motif
                </label>
                <select
                  value={effectiveCfg.motif}
                  onChange={(e) => patchCfg({ motif: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                >
                  {MOTIF_OPTIONS.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Backdrop Texture
                </label>
                <select
                  value={effectiveCfg.pattern}
                  onChange={(e) => patchCfg({ pattern: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                >
                  {PATTERN_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Floating Particles
                </label>
                <select
                  value={effectiveCfg.particle}
                  onChange={(e) => patchCfg({ particle: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                >
                  {PARTICLE_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <Images className="h-3 w-3 text-amber-400" /> Photo Arrangement
                </label>
                <select
                  value={effectiveCfg.photoLayout || 'polaroid-scatter'}
                  onChange={(e) => patchCfg({ photoLayout: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                >
                  {PHOTO_LAYOUT_THEMES.map((pl) => (
                    <option key={pl.id} value={pl.id}>{pl.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Photo Motion
                </label>
                <select
                  value={effectiveCfg.photoMotion || 'fade-rise'}
                  onChange={(e) => patchCfg({ photoMotion: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                >
                  {PHOTO_MOTION_OPTIONS.map((pm) => (
                    <option key={pm.id} value={pm.id}>{pm.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Motion Tempo
                </label>
                <select
                  value={effectiveCfg.photoMotionSpeed || 'normal'}
                  onChange={(e) => patchCfg({ photoMotionSpeed: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                >
                  {PHOTO_MOTION_SPEEDS.map((sp) => (
                    <option key={sp.id} value={sp.id}>{sp.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Particle Motion Density
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'subtle', label: 'Subtle Calm' },
                  { id: 'normal', label: 'Balanced Glow' },
                  { id: 'intense', label: 'Festive Burst' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => patchCfg({ motionIntensity: m.id })}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      (effectiveCfg.motionIntensity || 'normal') === m.id
                        ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
