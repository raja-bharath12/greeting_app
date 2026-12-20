import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import ThemeCard from '../../components/ThemeCard/ThemeCard';
import GreetingExperiencePlayer from '../../components/Animations/GreetingExperiencePlayer';
import { wishoraApi } from '../../services/api';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';
import { useIsMobile } from '../../hooks/useIsMobile';
import { EMOTION_OPTIONS, getGeneralThemes, parseThemeConfig } from '../../utils/themeUtils';

export default function ThemesPage() {
  const [searchParams] = useSearchParams();
  const initialOccasion = searchParams.get('occasionId') || '';
  const isMobile = useIsMobile();

  const [occasions, setOccasions] = useState([]);
  const [themes, setThemes] = useState([]);
  const [occasionId, setOccasionId] = useState(initialOccasion);
  const [mobileScope, setMobileScope] = useState(() => (initialOccasion ? 'all' : 'general'));
  const [emotion, setEmotion] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewTheme, setPreviewTheme] = useState(null);
  const { draft, updateDraft, resetDraftWith } = useGreetingDraft();
  const navigate = useNavigate();

  useEffect(() => {
    wishoraApi.getOccasions().then(setOccasions).catch(() => {});
  }, []);

  useEffect(() => {
    const nextOcc = searchParams.get('occasionId') || '';
    setOccasionId(nextOcc);
    if (nextOcc) {
      setMobileScope('all');
    }
  }, [searchParams]);

  useEffect(() => {
    if (!previewTheme) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setPreviewTheme(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [previewTheme]);

  useEffect(() => {
    const params = {};
    if (occasionId && (!isMobile || mobileScope === 'all')) {
      params.occasionId = occasionId;
    }
    if (emotion) params.emotion = emotion;
    if (experienceFilter) params.experienceType = experienceFilter;
    wishoraApi.getThemes(params).then(setThemes).catch(() => {});
  }, [occasionId, emotion, experienceFilter, isMobile, mobileScope]);

  const filteredThemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let pool = themes;
    if (isMobile && mobileScope === 'general' && !q) {
      const curated = getGeneralThemes(themes);
      if (curated.length > 0) {
        pool = curated;
      }
    }
    if (!q) return pool;
    return pool.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.occasionName.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.configJson || '').toLowerCase().includes(q)
    );
  }, [themes, searchQuery, isMobile, mobileScope]);

  const selectTheme = (theme) => {
    const cfg = parseThemeConfig(theme.configJson);
    const themePatch = {
      occasionId: theme.occasionId,
      occasionSlug: theme.occasionSlug || '',
      occasionName: theme.occasionName,
      themeId: theme.id,
      themeName: theme.name,
      themeConfigJson: theme.configJson,
      customThemeConfigJson: '',
      experienceType: theme.experienceType,
      surpriseRevealType: cfg.recommendedReveal || 'GIFT_BOX',
      musicId: theme.recommendedMusicId || 1,
    };
    if (draft.themeId !== theme.id) {
      resetDraftWith(themePatch, { step: 1, unlockStep: 2 });
    } else {
      updateDraft(themePatch, { step: 1, unlockStep: 2 });
    }
    navigate('/customize?step=2');
  };

  return (
    <div className="wishora-shell py-5 md:py-12 space-y-5 md:space-y-7">
      {/* Desktop Header (PC untouched) */}
      <div className="hidden md:flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">Theme Studio</p>
          <h1 className="mt-2 font-serif text-4xl font-bold">Unique Visual Themes For Every Occasion</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Each occasion unlocks bespoke 3D scenes, cultural artwork motifs, layouts, and customisable palettes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            updateDraft({}, { unlockStep: 2 });
            navigate('/customize?step=2');
          }}
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-5 py-2.5 text-xs font-bold text-white shadow-glow hover:opacity-95"
        >
          <SlidersHorizontal className="h-4 w-4" /> Open Custom Theme Mixer
        </button>
      </div>

      {/* Mobile Compact Header */}
      <div className="md:hidden space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-500">Step 1 • Pick Theme</p>
            <h1 className="mt-0.5 font-serif text-2xl font-bold leading-tight">General Theme Studio</h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Tap any theme to jump directly to Step 2 and customise it.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              updateDraft({}, { unlockStep: 2 });
              navigate('/customize?step=2');
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-3 py-2 text-[11px] font-bold text-white shadow-glow"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Mixer
          </button>
        </div>

        {/* Mobile General vs All Themes + Compact Search + Swipeable Mood Strip */}
        <div className="space-y-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileScope('general');
                setOccasionId('');
              }}
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                mobileScope === 'general'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300'
              }`}
            >
              ✨ General Themes
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileScope('all');
                setOccasionId('');
              }}
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                mobileScope === 'all'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300'
              }`}
            >
              All Themes
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search theme or style..."
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
            <select
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold"
            >
              <option value="">All Modes</option>
              <option value="CLASSIC">Classic</option>
              <option value="INTERACTIVE">Interactive</option>
              <option value="CINEMATIC">Cinematic</option>
            </select>
          </div>

          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setEmotion('')}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                !emotion ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950' : 'border border-slate-200 dark:border-white/15'
              }`}
            >
              All Moods
            </button>
            {EMOTION_OPTIONS.map((em) => (
              <button
                key={em.id}
                type="button"
                onClick={() => setEmotion(em.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  emotion === em.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                    : 'border border-slate-200 dark:border-white/15'
                }`}
              >
                {em.emoji} {em.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop Occasion Quick Chips + Filter Bar (PC untouched) */}
      <div className="hidden md:block space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOccasionId('')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              !occasionId
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
            }`}
          >
            All Occasions ({occasions.reduce((acc, o) => acc + (o.themeCount || 0), 0)})
          </button>
          {occasions.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setOccasionId(String(o.id))}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                String(occasionId) === String(o.id)
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
              }`}
            >
              {o.name} <span className="opacity-70">({o.themeCount})</span>
            </button>
          ))}
        </div>

        {/* Emotion + Experience + Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-3.5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setEmotion('')}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                !emotion ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950' : 'border border-slate-200 dark:border-white/15'
              }`}
            >
              All Emotions
            </button>
            {EMOTION_OPTIONS.map((em) => (
              <button
                key={em.id}
                type="button"
                onClick={() => setEmotion(em.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  emotion === em.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                    : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
                }`}
              >
                {em.emoji} {em.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
            >
              <option value="">All Modes</option>
              <option value="CLASSIC">Classic</option>
              <option value="INTERACTIVE">Interactive</option>
              <option value="CINEMATIC">Cinematic AI</option>
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search theme, 3D style, motif..."
                className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {filteredThemes.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
          <Sparkles className="mx-auto h-8 w-8 text-amber-400" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No themes matched those exact filters. Try clearing one filter or customize your own!
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredThemes.map((t) => (
            <ThemeCard
              key={t.id}
              theme={t}
              selected={draft.themeId === t.id}
              onSelect={selectTheme}
              onPreview={setPreviewTheme}
              occasionLabelOverride={isMobile && mobileScope === 'general' ? 'General Theme' : ''}
              selectLabel={isMobile ? 'Use Theme → Step 2' : ''}
            />
          ))}
        </div>
      )}

      {previewTheme && (
        <div
          onClick={() => setPreviewTheme(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-5xl max-h-[92dvh] overflow-y-auto space-y-3 my-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-slate-950/90 px-4 py-2.5 text-white">
              <div className="text-xs font-semibold">
                Previewing <span className="text-amber-300">{previewTheme.name}</span> • {previewTheme.occasionName}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const chosen = previewTheme;
                    setPreviewTheme(null);
                    selectTheme(chosen);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:opacity-95"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Use This Theme
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTheme(null)}
                  aria-label="Close theme preview"
                  className="rounded-xl border border-white/15 bg-white/10 p-1.5 text-white hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <GreetingExperiencePlayer
              autoStartReveal
              allowReactions={false}
              greeting={{
                recipientName: 'Your Loved One',
                senderName: 'You',
                occasionSlug: previewTheme.occasionSlug || '',
                occasionName: previewTheme.occasionName,
                themeName: previewTheme.name,
                experienceType: previewTheme.experienceType,
                surpriseRevealType: parseThemeConfig(previewTheme.configJson).recommendedReveal,
                themeConfigJson: previewTheme.configJson,
                stickersJson: JSON.stringify([previewTheme.occasionName, previewTheme.name]),
                message: `Live preview of the "${previewTheme.name}" theme. Customise its 3D scene, motif artwork, layout, palette, and photos in the Studio!`,
                media: [],
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
