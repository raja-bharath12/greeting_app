import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Baby,
  Cake,
  Flame,
  Gift,
  GraduationCap,
  Heart,
  HeartHandshake,
  Home,
  LayoutGrid,
  Orbit,
  Palette,
  PartyPopper,
  Plane,
  Search,
  Shuffle,
  Snowflake,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { wishoraApi } from '../../services/api';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const OCCASION_VISUALS = {
  birthday: { icon: Cake, accent: '#f59e0b', glow: 'rgba(245, 158, 11, 0.32)', mood: 'Joyful & Luminous' },
  anniversary: { icon: Heart, accent: '#fb7185', glow: 'rgba(251, 113, 133, 0.32)', mood: 'Timeless Romance' },
  wedding: { icon: HeartHandshake, accent: '#f43f5e', glow: 'rgba(244, 63, 94, 0.30)', mood: 'Grand Celebration' },
  friendship: { icon: Users, accent: '#2dd4bf', glow: 'rgba(45, 212, 191, 0.30)', mood: 'Warm & Fun' },
  valentine: { icon: Heart, accent: '#ec4899', glow: 'rgba(236, 72, 153, 0.34)', mood: 'Deeply Romantic' },
  graduation: { icon: GraduationCap, accent: '#818cf8', glow: 'rgba(129, 140, 248, 0.34)', mood: 'Proud Milestone' },
  diwali: { icon: Flame, accent: '#fb923c', glow: 'rgba(251, 146, 60, 0.36)', mood: 'Festival of Lights' },
  pongal: { icon: Sun, accent: '#facc15', glow: 'rgba(250, 204, 21, 0.32)', mood: 'Harvest Gratitude' },
  christmas: { icon: Snowflake, accent: '#34d399', glow: 'rgba(52, 211, 153, 0.32)', mood: 'Winter Wonder' },
  'new-year': { icon: Sparkles, accent: '#a78bfa', glow: 'rgba(167, 139, 250, 0.34)', mood: 'Fresh Beginnings' },
  family: { icon: Home, accent: '#fbbf24', glow: 'rgba(251, 191, 36, 0.28)', mood: 'Cozy Together' },
  'thank-you': { icon: Gift, accent: '#38bdf8', glow: 'rgba(56, 189, 248, 0.30)', mood: 'Heartfelt Thanks' },
  congratulations: { icon: Award, accent: '#eab308', glow: 'rgba(234, 179, 8, 0.32)', mood: 'Big Applause' },
  'baby-shower': { icon: Baby, accent: '#f9a8d4', glow: 'rgba(249, 168, 212, 0.34)', mood: 'Sweet Welcome' },
  housewarming: { icon: Home, accent: '#fb923c', glow: 'rgba(251, 146, 60, 0.30)', mood: 'New Chapters' },
  eid: { icon: Sparkles, accent: '#2dd4bf', glow: 'rgba(45, 212, 191, 0.32)', mood: 'Blessed Joy' },
  'mothers-fathers-day': { icon: Heart, accent: '#fb7185', glow: 'rgba(251, 113, 133, 0.30)', mood: 'Pure Gratitude' },
  'raksha-bandhan': { icon: HeartHandshake, accent: '#c084fc', glow: 'rgba(192, 132, 252, 0.32)', mood: 'Unbreakable Bond' },
  onam: { icon: Sun, accent: '#facc15', glow: 'rgba(250, 204, 21, 0.32)', mood: 'Golden Festivity' },
  holi: { icon: Palette, accent: '#e879f9', glow: 'rgba(232, 121, 249, 0.36)', mood: 'Splash of Colors' },
  'get-well-soon': { icon: Sun, accent: '#4ade80', glow: 'rgba(74, 222, 128, 0.30)', mood: 'Healing Warmth' },
  farewell: { icon: Plane, accent: '#60a5fa', glow: 'rgba(96, 165, 250, 0.30)', mood: 'Fond Wishes' },
  'miss-you': { icon: Sparkles, accent: '#a78bfa', glow: 'rgba(167, 139, 250, 0.30)', mood: 'Close at Heart' },
  teachers: { icon: Award, accent: '#f59e0b', glow: 'rgba(245, 158, 11, 0.32)', mood: 'Respect & Thanks' },
};

const FALLBACK_ACCENTS = [
  { accent: '#f59e0b', glow: 'rgba(245, 158, 11, 0.30)' },
  { accent: '#fb7185', glow: 'rgba(251, 113, 133, 0.30)' },
  { accent: '#38bdf8', glow: 'rgba(56, 189, 248, 0.30)' },
  { accent: '#a78bfa', glow: 'rgba(167, 139, 250, 0.30)' },
  { accent: '#34d399', glow: 'rgba(52, 211, 153, 0.30)' },
];

function getVisualForOccasion(occ, idx = 0) {
  const slug = String(occ?.slug || '').toLowerCase();
  const matchedKey = Object.keys(OCCASION_VISUALS).find(
    (key) => slug === key || slug.includes(key)
  );
  if (matchedKey) return OCCASION_VISUALS[matchedKey];
  const fb = FALLBACK_ACCENTS[idx % FALLBACK_ACCENTS.length];
  return {
    icon: PartyPopper,
    accent: fb.accent,
    glow: fb.glow,
    mood: occ?.category || 'Special Moment',
  };
}

// Compute balanced dual-ellipse constellation coordinates clearing the central Spotlight orb.
function computeConstellationNodes(list) {
  const total = list.length;
  if (total === 0) return [];
  const innerCount = Math.min(8, Math.max(0, Math.floor(total * 0.36)));
  const outerCount = total - innerCount;

  return list.map((occ, idx) => {
    const isInner = idx < innerCount;
    const ringIndex = isInner ? idx : idx - innerCount;
    const ringTotal = isInner ? innerCount : Math.max(1, outerCount);
    const angleOffset = isInner ? -Math.PI / 2 + 0.18 : -Math.PI / 2;
    const angle = angleOffset + (ringIndex / ringTotal) * Math.PI * 2;
    const rx = isInner ? 31 : 44.5;
    const ry = isInner ? 34.5 : 44.5;

    return {
      occ,
      idx,
      x: 50 + Math.cos(angle) * rx,
      y: 50 + Math.sin(angle) * ry,
      isInner,
    };
  });
}

function TiltOccasionCard({ occ, visual, active, onFocus, onSelect }) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const Icon = visual.icon;

  const handleMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 10,
      gx: px * 100,
      gy: py * 100,
    });
  };

  return (
    <button
      ref={cardRef}
      type="button"
      onPointerMove={handleMove}
      onPointerEnter={onFocus}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })}
      onClick={() => onSelect(occ)}
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left backdrop-blur-md transition-shadow duration-200 focus-visible:outline-none focus-visible:ring-2"
      style={{
        borderColor: active ? `${visual.accent}aa` : 'rgba(148,163,184,0.22)',
        background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, ${visual.glow}, rgba(15,23,42,0.03) 68%)`,
        transform: `perspective(700px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        boxShadow: active ? `0 12px 32px ${visual.glow}` : '0 8px 24px rgba(0,0,0,0.08)',
        transition: 'transform 120ms ease-out, border-color 180ms ease, box-shadow 220ms ease',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-110"
          style={{
            borderColor: `${visual.accent}55`,
            background: `${visual.accent}20`,
            color: visual.accent,
          }}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span
          className="rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
          style={{
            borderColor: `${visual.accent}44`,
            color: visual.accent,
            background: `${visual.accent}14`,
          }}
        >
          {occ.category || 'Occasion'}
        </span>
      </div>

      <div className="mt-4">
        <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-snug">
          {occ.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
          {occ.description || visual.mood}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between text-[11px] font-semibold">
        <span className="text-slate-500 dark:text-slate-400">
          {occ.themeCount || 3}+ themes
        </span>
        <span
          className="inline-flex items-center gap-1 transition-transform duration-200 group-hover:translate-x-1"
          style={{ color: visual.accent }}
        >
          Explore <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </button>
  );
}

export default function OccasionsPage() {
  const [occasions, setOccasions] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [viewMode, setViewMode] = useState('constellation');
  const [searchOpen, setSearchOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [spinning, setSpinning] = useState(false);

  const searchInputRef = useRef(null);
  const spinTimerRef = useRef(null);
  const stageRef = useRef(null);

  const reducedMotion = useReducedMotion();
  const { draft, updateDraft, resetDraftWith } = useGreetingDraft();
  const navigate = useNavigate();

  // Gentle cursor-driven parallax for the constellation sky
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const skyX = useSpring(px, { stiffness: 90, damping: 20 });
  const skyY = useSpring(py, { stiffness: 90, damping: 20 });

  useEffect(() => {
    wishoraApi
      .getOccasions()
      .then((rows) => {
        setOccasions(rows);
        if (rows.length > 0) setActiveId(rows[0].id);
      })
      .finally(() => setLoading(false));
    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(occasions.map((o) => o.category).filter(Boolean)));
    return ['All', ...uniq];
  }, [occasions]);

  const trimmedQuery = query.trim().toLowerCase();

  const matchingIds = useMemo(() => {
    return new Set(
      occasions
        .filter((o) => {
          const catOk = category === 'All' || o.category === category;
          const qOk =
            !trimmedQuery ||
            String(o.name || '').toLowerCase().includes(trimmedQuery) ||
            String(o.slug || '').toLowerCase().includes(trimmedQuery) ||
            String(o.category || '').toLowerCase().includes(trimmedQuery);
          return catOk && qOk;
        })
        .map((o) => o.id)
    );
  }, [occasions, category, trimmedQuery]);

  const filteredList = useMemo(
    () => occasions.filter((o) => matchingIds.has(o.id)),
    [occasions, matchingIds]
  );

  // Keep spotlight focused on a visible occasion when filtering/searching
  useEffect(() => {
    if (filteredList.length > 0 && !matchingIds.has(activeId)) {
      setActiveId(filteredList[0].id);
    }
  }, [filteredList, matchingIds, activeId]);

  const nodes = useMemo(() => computeConstellationNodes(occasions), [occasions]);

  const activeNode = useMemo(
    () => nodes.find((n) => n.occ.id === activeId) || nodes[0] || null,
    [nodes, activeId]
  );

  const activeVisual = activeNode
    ? getVisualForOccasion(activeNode.occ, activeNode.idx)
    : getVisualForOccasion({}, 0);
  const ActiveIcon = activeVisual.icon;

  // Sister nodes in the same category glow with connecting constellation threads
  const connectedNodes = useMemo(() => {
    if (!activeNode) return [];
    return nodes.filter(
      (n) => n.occ.id !== activeNode.occ.id && n.occ.category === activeNode.occ.category && matchingIds.has(n.occ.id)
    );
  }, [nodes, activeNode, matchingIds]);

  const handleSelect = (occ) => {
    const occPatch = { occasionId: occ.id, occasionSlug: occ.slug, occasionName: occ.name };
    if (draft.occasionId !== occ.id) {
      resetDraftWith(occPatch, { step: 1, unlockStep: 2 });
    } else {
      updateDraft(occPatch, { step: 1, unlockStep: 2 });
    }
    navigate(`/themes?occasionId=${occ.id}`);
  };

  const handleSurpriseMe = () => {
    if (filteredList.length === 0 || spinning) return;
    setSpinning(true);
    const totalHops = Math.min(12, Math.max(7, filteredList.length));
    let hop = 0;

    const step = () => {
      const pick = filteredList[Math.floor(Math.random() * filteredList.length)];
      setActiveId(pick.id);
      hop += 1;
      if (hop >= totalHops) {
        setSpinning(false);
        return;
      }
      const delay = 55 + hop * 22;
      spinTimerRef.current = setTimeout(step, delay);
    };
    step();
  };

  const handleStageMove = (e) => {
    if (reducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    px.set(nx * -18);
    py.set(ny * -14);
  };

  const handleStageLeave = () => {
    px.set(0);
    py.set(0);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (filteredList.length > 0) handleSelect(filteredList[0]);
  };

  return (
    <div className="relative min-h-[calc(100dvh-5.5rem)] overflow-hidden">
      {/* Reactive Ambient Sky Aura morphing with the active occasion */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-700">
        <div
          className="absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[130px] transition-all duration-700"
          style={{ background: activeVisual.glow, opacity: 0.55 }}
        />
        <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-amber-400/10 blur-[110px]" />
        <div className="absolute right-0 bottom-10 h-80 w-80 rounded-full bg-indigo-500/10 blur-[120px]" />
      </div>

      <div className="wishora-shell py-5 sm:py-7 space-y-5">
        {/* Top Bar: Title, Surprise Roulette, View Toggle & Expandable Search */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-500">
              Interactive Explorer
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              Occasions
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleSurpriseMe}
              disabled={spinning || filteredList.length === 0}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-400/15 px-3.5 text-xs font-bold text-amber-600 dark:text-amber-300 backdrop-blur-md transition hover:bg-amber-400/25 disabled:opacity-60"
            >
              <Shuffle className={`h-3.5 w-3.5 ${spinning ? 'animate-spin' : ''}`} />
              <span>{spinning ? 'Picking…' : 'Surprise Me'}</span>
            </button>

            <div className="hidden md:inline-flex rounded-full border border-slate-300/70 dark:border-white/15 bg-white/75 dark:bg-white/[0.05] p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setViewMode('constellation')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'constellation'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Orbit className="h-3.5 w-3.5" /> Constellation
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'grid'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Tilt Cards
              </button>
            </div>

            <AnimatePresence initial={false} mode="wait">
              {searchOpen ? (
                <motion.form
                  key="search-form"
                  initial={{ opacity: 0, width: 42 }}
                  animate={{ opacity: 1, width: 'min(290px, 64vw)' }}
                  exit={{ opacity: 0, width: 42 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  onSubmit={handleSearchSubmit}
                  className="flex h-10 items-center gap-2 overflow-hidden rounded-full border border-amber-400/50 bg-white/90 dark:bg-slate-950/90 px-3.5 shadow-lg backdrop-blur-xl"
                >
                  <Search className="h-4 w-4 shrink-0 text-amber-500" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setQuery('');
                        setSearchOpen(false);
                      }
                    }}
                    placeholder="Search occasion..."
                    aria-label="Search occasions"
                    className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Clear search"
                      className="rounded-full p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSearchOpen(false);
                    }}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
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
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search occasions"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] px-3.5 text-xs font-semibold text-slate-800 dark:text-white backdrop-blur-md transition hover:border-amber-400/60 hover:bg-amber-400/15"
                >
                  <Search className="h-3.5 w-3.5 text-amber-500" />
                  <span className="hidden sm:inline">Search</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Category Filter Strip */}
        {!loading && categories.length > 2 && (
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    selected
                      ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-sm'
                      : 'border-slate-300/70 dark:border-white/12 bg-white/60 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:border-amber-400/50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Loading / Empty States */}
        {loading ? (
          <div className="flex min-h-[58vh] flex-wrap items-center justify-center gap-4">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-white/5"
                style={{ width: `${140 + (i % 3) * 36}px` }}
              />
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-center">
            <p className="font-serif text-xl text-slate-700 dark:text-slate-200">
              No occasion matched &ldquo;{query.trim() || category}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
              className="rounded-full bg-amber-400 px-5 py-2 text-xs font-bold text-slate-950"
            >
              Show All Occasions
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Interactive Constellation Stage */}
            {viewMode === 'constellation' && (
              <div
                ref={stageRef}
                onPointerMove={handleStageMove}
                onPointerLeave={handleStageLeave}
                className="relative hidden md:block h-[650px] lg:h-[680px] w-full overflow-hidden rounded-3xl border border-slate-200/70 dark:border-white/10 bg-white/35 dark:bg-slate-950/35 backdrop-blur-sm"
              >
                {/* Faint orbital guide rings */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-[69%] w-[62%] rounded-full border border-dashed border-slate-400/20 dark:border-white/[0.08]" />
                </div>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-[89%] w-[89%] rounded-full border border-dashed border-slate-400/15 dark:border-white/[0.05]" />
                </div>

                {/* Parallax SVG Constellation Threads + Interactive Nodes */}
                <motion.div
                  style={{ x: skyX, y: skyY }}
                  className="absolute inset-0 will-change-transform"
                >
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    {activeNode && (
                      <line
                        x1="50"
                        y1="50"
                        x2={activeNode.x}
                        y2={activeNode.y}
                        stroke={activeVisual.accent}
                        strokeWidth="0.32"
                        strokeOpacity="0.85"
                        strokeDasharray="1.1 0.8"
                      />
                    )}
                    {activeNode &&
                      connectedNodes.map((target) => (
                        <line
                          key={target.occ.id}
                          x1={activeNode.x}
                          y1={activeNode.y}
                          x2={target.x}
                          y2={target.y}
                          stroke={activeVisual.accent}
                          strokeWidth="0.18"
                          strokeOpacity="0.38"
                        />
                      ))}
                  </svg>

                  {nodes.map(({ occ, idx, x, y }) => {
                    const visual = getVisualForOccasion(occ, idx);
                    const NodeIcon = visual.icon;
                    const isMatched = matchingIds.has(occ.id);
                    const isActive = activeNode?.occ.id === occ.id;
                    const isSister =
                      activeNode &&
                      !isActive &&
                      isMatched &&
                      occ.category === activeNode.occ.category;

                    return (
                      <div
                        key={occ.id}
                        className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
                        style={{
                          left: `${x}%`,
                          top: `${y}%`,
                          zIndex: isActive ? 30 : isSister ? 20 : 10,
                        }}
                      >
                        <motion.button
                          type="button"
                          onPointerEnter={() => !spinning && setActiveId(occ.id)}
                          onFocus={() => setActiveId(occ.id)}
                          onClick={() => handleSelect(occ)}
                          animate={{
                            scale: isActive ? 1.12 : isMatched ? 1 : 0.88,
                            opacity: isMatched ? 1 : 0.22,
                          }}
                          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                          className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition-shadow focus-visible:outline-none focus-visible:ring-2"
                          style={{
                            borderColor: isActive
                              ? visual.accent
                              : isSister
                              ? `${visual.accent}88`
                              : 'rgba(148,163,184,0.28)',
                            background: isActive
                              ? `${visual.accent}28`
                              : 'rgba(15, 23, 42, 0.42)',
                            color: '#f8fafc',
                            boxShadow: isActive
                              ? `0 0 28px ${visual.glow}, 0 0 0 2px ${visual.accent}55`
                              : isSister
                              ? `0 0 18px ${visual.glow}`
                              : '0 4px 16px rgba(0,0,0,0.18)',
                          }}
                        >
                          <span
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                            style={{ background: `${visual.accent}2e`, color: visual.accent }}
                          >
                            <NodeIcon className="h-3 w-3" />
                          </span>
                          <span>{occ.name}</span>
                        </motion.button>
                      </div>
                    );
                  })}
                </motion.div>

                {/* Center Interactive Live Spotlight Orb */}
                {activeNode && (
                  <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeNode.occ.id}
                        initial={{ opacity: 0, scale: 0.92, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -8 }}
                        transition={{ duration: 0.22 }}
                        className="pointer-events-auto w-[275px] rounded-3xl border p-5 text-center backdrop-blur-xl shadow-2xl"
                        style={{
                          borderColor: `${activeVisual.accent}77`,
                          background:
                            'radial-gradient(circle at 50% 0%, ' +
                            activeVisual.glow +
                            ', rgba(12, 10, 22, 0.78) 68%)',
                          boxShadow: `0 20px 60px ${activeVisual.glow}`,
                        }}
                      >
                        <div
                          className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border"
                          style={{
                            borderColor: `${activeVisual.accent}66`,
                            background: `${activeVisual.accent}24`,
                            color: activeVisual.accent,
                          }}
                        >
                          <ActiveIcon className="h-6 w-6" />
                        </div>

                        <p
                          className="mt-3 text-[10px] font-bold uppercase tracking-[0.2em]"
                          style={{ color: activeVisual.accent }}
                        >
                          {activeNode.occ.category || 'Occasion'} • {activeNode.occ.themeCount || 3}+ Themes
                        </p>
                        <h2 className="mt-1 font-serif text-2xl font-bold text-white leading-tight">
                          {activeNode.occ.name}
                        </h2>
                        <p className="mt-1.5 line-clamp-2 text-xs text-slate-300">
                          {activeNode.occ.description || activeVisual.mood}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleSelect(activeNode.occ)}
                          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-slate-950 shadow-md transition hover:scale-[1.03] active:scale-[0.98]"
                          style={{ background: activeVisual.accent }}
                        >
                          Explore Themes <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                )}

                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-black/30 px-3.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md">
                  Hover any occasion to preview &amp; connect related themes • Click to open
                </div>
              </div>
            )}

            {/* 3D Tilt Cards Grid (always visible on mobile, selectable on desktop) */}
            <div
              className={`${
                viewMode === 'grid' ? 'grid' : 'grid md:hidden'
              } gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pb-8`}
            >
              {filteredList.map((occ, idx) => (
                <TiltOccasionCard
                  key={occ.id}
                  occ={occ}
                  visual={getVisualForOccasion(occ, idx)}
                  active={activeId === occ.id}
                  onFocus={() => setActiveId(occ.id)}
                  onSelect={handleSelect}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
