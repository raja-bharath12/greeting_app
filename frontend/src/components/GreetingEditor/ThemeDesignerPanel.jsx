import { RotateCcw, Palette, Box, Layers, Sparkles, Type, ShieldCheck, Move3d, Gauge, Sun, Images, Check } from 'lucide-react';
import {
  ATMOSPHERE_GLOW_OPTIONS,
  ATMOSPHERE_MOOD_PRESETS,
  ATMOSPHERE_SPEED_OPTIONS,
  CARD_STYLE_OPTIONS,
  FONT_OPTIONS,
  INTERACTIVE_PROP_OPTIONS,
  LAYOUT_OPTIONS,
  MOTIF_OPTIONS,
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

export default function ThemeDesignerPanel({
  baseConfigJson,
  customConfigJson,
  onChangeCustomConfig,
  onReset,
}) {
  const effectiveCfg = parseThemeConfig(customConfigJson || baseConfigJson);

  const patchCfg = (patch) => {
    const next = { ...effectiveCfg, ...patch };
    onChangeCustomConfig(JSON.stringify(next));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold">Custom Theme Designer & 60fps Engine</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Configure interactive physics props, multi-layer parallax, smart text safe-zones, 3D worlds, and frames.
          </p>
        </div>
        {customConfigJson && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset to Base Theme
          </button>
        )}
      </div>

      {/* Interactive Props & Tactile Physics */}
      <div className="space-y-2.5 rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
          <Sparkles className="h-3.5 w-3.5" /> Interactive Tactile Decor (Outside Text Safe-Zone)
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

      {/* Palette Moods & Custom Pickers */}
      <div className="space-y-3 rounded-2xl border border-slate-200 dark:border-white/10 p-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
          <Palette className="h-3.5 w-3.5" /> Color Palette & Backdrop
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

      {/* 3D WebGL Atmosphere Studio */}
      <div className="space-y-4 rounded-2xl border border-indigo-400/25 bg-indigo-500/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
            <Box className="h-3.5 w-3.5" /> 3D Atmosphere Scene & Lighting
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ATMOSPHERE_MOOD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  patchCfg({
                    scene3d: preset.scene3d,
                    atmosphereSpeed: preset.atmosphereSpeed,
                    atmosphereGlow: preset.atmosphereGlow,
                  })
                }
                className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                  effectiveCfg.scene3d === preset.scene3d &&
                  effectiveCfg.atmosphereSpeed === preset.atmosphereSpeed &&
                  effectiveCfg.atmosphereGlow === preset.atmosphereGlow
                    ? 'border-amber-400 bg-amber-400/20 text-amber-400'
                    : 'border-slate-200 dark:border-white/15 hover:border-amber-400/40'
                }`}
              >
                ✨ {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {SCENE_3D_OPTIONS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => patchCfg({ scene3d: sc.id })}
              className={`rounded-xl border px-3 py-2 text-left transition ${
                effectiveCfg.scene3d === sc.id
                  ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                  : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
              }`}
            >
              <div className="text-xs font-semibold">{sc.label}</div>
              {sc.tag && <div className="mt-0.5 text-[10px] opacity-70">{sc.tag}</div>}
            </button>
          ))}
        </div>

        <div className="grid gap-3 pt-1 sm:grid-cols-2">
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
      </div>

      {/* Card Style & Layout */}
      <div className="grid gap-5 sm:grid-cols-2">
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
      </div>

      {/* Motif, Pattern, Particle, Font & Motion */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Occasion Artwork Motif
          </label>
          <select
            value={effectiveCfg.motif}
            onChange={(e) => patchCfg({ motif: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold"
          >
            {MOTIF_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Backdrop Texture Pattern
          </label>
          <select
            value={effectiveCfg.pattern}
            onChange={(e) => patchCfg({ pattern: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold"
          >
            {PATTERN_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Floating Particle Effect
          </label>
          <select
            value={effectiveCfg.particle}
            onChange={(e) => patchCfg({ particle: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold"
          >
            {PARTICLE_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Type className="h-3.5 w-3.5 text-amber-400" /> Display Typography
          </label>
          <select
            value={effectiveCfg.font}
            onChange={(e) => patchCfg({ font: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Scroll-Down Photo Gallery Arrangement & Motion */}
      <div className="space-y-3 rounded-2xl border border-slate-200 dark:border-white/10 p-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
          <Images className="h-3.5 w-3.5" /> Photo Arrangement Theme & Scroll Motion
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Arrangement Theme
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
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Particle Motion Density
        </label>
        <div className="flex gap-2">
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
  );
}
