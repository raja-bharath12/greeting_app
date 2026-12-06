import { motion } from 'framer-motion';
import { Eye, Sparkles, Check, Box } from 'lucide-react';
import { parseThemeConfig, isLightColor } from '../../utils/themeUtils';
import OccasionMotifOverlay from '../Animations/OccasionMotifOverlay';

export default function ThemeCard({
  theme,
  selected,
  onSelect,
  onPreview,
  occasionLabelOverride = '',
  selectLabel = '',
}) {
  const cfg = parseThemeConfig(theme.configJson);
  const lightBg = isLightColor(cfg.bg);

  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(theme)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(theme);
        }
      }}
      whileHover={{ y: -4 }}
      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border transition-all ${
        selected
          ? 'border-amber-400 ring-2 ring-amber-400/50 shadow-glow'
          : 'border-slate-200/80 dark:border-white/10 hover:border-amber-400/60'
      } bg-white dark:bg-white/[0.04]`}
    >
      <div
        className="relative flex h-48 flex-col justify-between p-5 overflow-hidden"
        style={{
          background: cfg.bgGradient || cfg.bg,
          color: lightBg ? '#1e293b' : '#f8fafc',
        }}
      >
        <OccasionMotifOverlay cfg={cfg} compact />

        <div
          className="pointer-events-none absolute -left-8 -bottom-8 h-32 w-32 rounded-full blur-2xl opacity-35"
          style={{ background: cfg.secondary || cfg.accent }}
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <span
            className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border backdrop-blur-sm"
            style={{ borderColor: `${cfg.accent}66`, color: cfg.accent, background: `${cfg.accent}18` }}
          >
            {theme.experienceType}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${
              lightBg ? 'bg-emerald-600/15 text-emerald-700' : 'bg-emerald-500/20 text-emerald-300'
            }`}
          >
            Free
          </span>
        </div>

        <div className="relative z-10 pr-12">
          <p className="text-[11px] uppercase tracking-widest opacity-80 font-semibold">
            {occasionLabelOverride || theme.occasionName}
          </p>
          <h3 className="mt-1 text-2xl font-bold leading-tight" style={{ fontFamily: cfg.font }}>
            {theme.name}
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] opacity-85">
            <span className="rounded-md bg-black/25 px-2 py-0.5 text-white backdrop-blur-sm">
              3D: {cfg.scene3d}
            </span>
            <span className="rounded-md bg-black/25 px-2 py-0.5 text-white backdrop-blur-sm">
              {cfg.cardStyle}
            </span>
            <span className="rounded-md bg-black/25 px-2 py-0.5 text-white backdrop-blur-sm">
              {cfg.layout}
            </span>
            <span className="rounded-md bg-black/25 px-2 py-0.5 text-white backdrop-blur-sm">
              {cfg.interactiveProp}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="inline-flex items-center gap-1 capitalize">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Mood: {theme.emotionTag}
            </span>
            <span className="inline-flex items-center gap-1">
              <Box className="h-3 w-3 text-amber-400" /> {cfg.particle}
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{theme.description}</p>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(theme);
            }}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              selected
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90'
            }`}
          >
            {selected && <Check className="h-3.5 w-3.5" />}
            {selected ? 'Selected' : (selectLabel || 'Use & Customize')}
          </button>
          {onPreview && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreview(theme);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Eye className="h-3.5 w-3.5" /> Preview
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
