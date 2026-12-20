import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { wishoraApi } from '../../services/api';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';

const FLOAT_ANIMATIONS = ['occasionFloatA', 'occasionFloatB', 'occasionFloatC'];

const ACCENT_STYLES = [
  'hover:border-amber-400/70 hover:text-amber-600 dark:hover:text-amber-200 hover:shadow-[0_0_28px_rgba(251,191,36,0.28)]',
  'hover:border-rose-400/70 hover:text-rose-600 dark:hover:text-rose-200 hover:shadow-[0_0_28px_rgba(251,113,133,0.28)]',
  'hover:border-indigo-400/70 hover:text-indigo-600 dark:hover:text-indigo-200 hover:shadow-[0_0_28px_rgba(129,140,248,0.28)]',
  'hover:border-emerald-400/70 hover:text-emerald-600 dark:hover:text-emerald-200 hover:shadow-[0_0_28px_rgba(52,211,153,0.25)]',
  'hover:border-fuchsia-400/70 hover:text-fuchsia-600 dark:hover:text-fuchsia-200 hover:shadow-[0_0_28px_rgba(232,121,249,0.26)]',
];

const SIZE_CLASSES = [
  'px-5 py-2.5 text-base sm:px-6 sm:py-3 sm:text-lg',
  'px-4 py-2 text-sm sm:px-5 sm:py-2.5 sm:text-base',
  'px-5 py-2.5 text-sm sm:px-7 sm:py-3.5 sm:text-xl',
  'px-4 py-2 text-sm sm:px-5 sm:py-2.5 sm:text-[15px]',
];

function computeFloatStyle(index, total) {
  const cols = total <= 8 ? 3 : 4;
  const rows = Math.max(1, Math.ceil(total / cols));
  const row = Math.floor(index / cols);
  const col = index % cols;

  // Deterministic organic jitter within each grid cell so names fly freely without stacking
  const hashA = Math.sin((index + 1) * 12.9898) * 43758.5453;
  const jitterX = (hashA - Math.floor(hashA) - 0.5) * 8;
  const hashB = Math.sin((index + 1) * 78.233) * 19341.1234;
  const jitterY = (hashB - Math.floor(hashB) - 0.5) * 6;

  const rowOffset = row % 2 === 1 ? 5 : -2;
  const baseX = ((col + 0.5) / cols) * 84 + 8;
  const baseY = ((row + 0.5) / rows) * 82 + 9;

  const leftPct = Math.min(88, Math.max(12, baseX + rowOffset + jitterX));
  const topPct = Math.min(90, Math.max(10, baseY + jitterY));

  const duration = 9 + (index % 5) * 1.9;
  const delay = -(index * 1.37);
  const animationName = FLOAT_ANIMATIONS[index % FLOAT_ANIMATIONS.length];

  return { leftPct, topPct, duration, delay, animationName };
}

export default function OccasionsPage() {
  const [occasions, setOccasions] = useState([]);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const searchInputRef = useRef(null);
  const { draft, updateDraft, resetDraftWith } = useGreetingDraft();
  const navigate = useNavigate();

  useEffect(() => {
    wishoraApi
      .getOccasions()
      .then(setOccasions)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const trimmedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!trimmedQuery) return occasions;
    return occasions.filter((o) =>
      String(o.name || '').toLowerCase().includes(trimmedQuery) ||
      String(o.slug || '').toLowerCase().includes(trimmedQuery)
    );
  }, [occasions, trimmedQuery]);

  const handleSelect = (occ) => {
    const occPatch = { occasionId: occ.id, occasionSlug: occ.slug, occasionName: occ.name };
    if (draft.occasionId !== occ.id) {
      resetDraftWith(occPatch, { step: 1, unlockStep: 2 });
    } else {
      updateDraft(occPatch, { step: 1, unlockStep: 2 });
    }
    navigate(`/themes?occasionId=${occ.id}`);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (filtered.length > 0) {
      handleSelect(filtered[0]);
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    searchInputRef.current?.focus();
  };

  const handleCloseSearch = () => {
    setQuery('');
    setSearchOpen(false);
  };

  return (
    <div className="relative min-h-[calc(100dvh-5.5rem)] overflow-hidden">
      {/* Subtle ambient background glow */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-amber-400/10 blur-[110px]" />
        <div className="absolute right-0 top-1/3 h-80 w-80 rounded-full bg-rose-500/10 blur-[120px]" />
        <div className="absolute bottom-10 left-1/3 h-72 w-72 rounded-full bg-indigo-500/10 blur-[120px]" />
      </div>

      <div className="wishora-shell py-6 sm:py-8">
        {/* Minimal header with Search button pinned to the top-right corner */}
        <div className="relative z-20 flex items-center justify-between gap-3">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
            Occasions
          </h1>

          <div className="flex items-center justify-end gap-2">
            <AnimatePresence initial={false} mode="wait">
              {searchOpen ? (
                <motion.form
                  key="search-form"
                  initial={{ opacity: 0, width: 44 }}
                  animate={{ opacity: 1, width: 'min(320px, 68vw)' }}
                  exit={{ opacity: 0, width: 44 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  onSubmit={handleSearchSubmit}
                  className="flex items-center gap-2 overflow-hidden rounded-full border border-amber-400/50 bg-white/85 dark:bg-slate-950/85 px-3.5 py-2 shadow-lg backdrop-blur-xl"
                >
                  <Search className="h-4 w-4 shrink-0 text-amber-500" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') handleCloseSearch();
                    }}
                    placeholder="Search occasion..."
                    aria-label="Search occasions"
                    className="w-full min-w-0 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      aria-label="Clear search"
                      className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-slate-700 dark:hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleCloseSearch}
                    aria-label="Close search"
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    Done
                  </button>
                </motion.form>
              ) : (
                <motion.button
                  key="search-btn"
                  type="button"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.16 }}
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search occasions"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] px-4 text-sm font-semibold text-slate-800 dark:text-white shadow-sm backdrop-blur-xl transition hover:border-amber-400/60 hover:bg-amber-400/15"
                >
                  <Search className="h-4 w-4 text-amber-500" />
                  <span className="hidden sm:inline">Search</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Floating Occasion Names Stage */}
        {loading ? (
          <div className="mt-10 flex min-h-[58vh] flex-wrap items-center justify-center gap-5 px-4">
            {[...Array(14)].map((_, i) => (
              <div
                key={i}
                className="h-11 animate-pulse rounded-full bg-slate-200/80 dark:bg-white/5"
                style={{ width: `${110 + (i % 4) * 28}px` }}
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-16 flex min-h-[45vh] flex-col items-center justify-center gap-3 text-center">
            <p className="font-serif text-xl text-slate-700 dark:text-slate-200">
              No occasion found for &ldquo;{query.trim()}&rdquo;
            </p>
            <button
              type="button"
              onClick={handleClearSearch}
              className="rounded-full bg-amber-400 px-5 py-2 text-xs font-bold text-slate-950 transition hover:opacity-90"
            >
              Show All Occasions
            </button>
          </div>
        ) : trimmedQuery ? (
          <div className="mt-10 flex min-h-[54vh] flex-wrap content-center items-center justify-center gap-4 sm:gap-6 px-2">
            {filtered.map((occ, idx) => {
              const duration = 7 + (idx % 4) * 1.4;
              const animationName = FLOAT_ANIMATIONS[idx % FLOAT_ANIMATIONS.length];
              return (
                <button
                  key={occ.id}
                  type="button"
                  onClick={() => handleSelect(occ)}
                  className={`occasion-float-pill rounded-full border border-amber-400/50 bg-white/85 dark:bg-white/[0.08] font-serif font-semibold text-slate-900 dark:text-white shadow-[0_0_24px_rgba(251,191,36,0.18)] backdrop-blur-md transition duration-200 hover:scale-110 ${
                    SIZE_CLASSES[idx % SIZE_CLASSES.length]
                  } ${ACCENT_STYLES[idx % ACCENT_STYLES.length]}`}
                  style={{
                    animationName,
                    animationDuration: `${duration}s`,
                    animationDelay: `${-(idx * 0.9)}s`,
                  }}
                >
                  {occ.name}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            {/* Desktop & Tablet free-floating spatial sky */}
            <div className="relative mt-4 hidden md:block min-h-[72vh] w-full">
              {filtered.map((occ, idx) => {
                const { leftPct, topPct, duration, delay, animationName } = computeFloatStyle(
                  idx,
                  filtered.length
                );
                return (
                  <div
                    key={occ.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-200 hover:z-30"
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(occ)}
                      className={`occasion-float-pill whitespace-nowrap rounded-full border border-slate-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] font-serif font-semibold text-slate-800 dark:text-slate-100 shadow-lg backdrop-blur-md transition duration-200 hover:scale-110 focus-visible:scale-110 focus-visible:outline-none ${
                        SIZE_CLASSES[idx % SIZE_CLASSES.length]
                      } ${ACCENT_STYLES[idx % ACCENT_STYLES.length]}`}
                      style={{
                        animationName,
                        animationDuration: `${duration}s`,
                        animationDelay: `${delay}s`,
                      }}
                    >
                      {occ.name}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Mobile airy staggered floating layout */}
            <div className="mt-8 flex md:hidden min-h-[65vh] flex-wrap content-center items-center justify-center gap-3.5 px-1 pb-10">
              {filtered.map((occ, idx) => {
                const duration = 8 + (idx % 4) * 1.6;
                const animationName = FLOAT_ANIMATIONS[idx % FLOAT_ANIMATIONS.length];
                return (
                  <button
                    key={occ.id}
                    type="button"
                    onClick={() => handleSelect(occ)}
                    className={`occasion-float-pill rounded-full border border-slate-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] px-4 py-2.5 font-serif text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-md backdrop-blur-md transition duration-200 active:scale-95 ${
                      ACCENT_STYLES[idx % ACCENT_STYLES.length]
                    }`}
                    style={{
                      animationName,
                      animationDuration: `${duration}s`,
                      animationDelay: `${-(idx * 1.1)}s`,
                    }}
                  >
                    {occ.name}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
