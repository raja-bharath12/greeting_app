import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Check, Sparkles, Hand } from 'lucide-react';
import OccasionMotifOverlay from '../Animations/OccasionMotifOverlay';
import { isLightColor, parseThemeConfig } from '../../utils/themeUtils';

export default function TemplateCoverflowCarousel({
  themes = [],
  occasions = [],
  selectedThemeId,
  onSelectTheme,
}) {
  const stageRef = useRef(null);
  const pointerRef = useRef({ active: false, pointerId: null, startX: 0, moved: false });

  const [occasionFilter, setOccasionFilter] = useState('ALL');
  const [stageWidth, setStageWidth] = useState(560);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const visibleThemes = useMemo(() => {
    if (occasionFilter === 'ALL') return themes;
    return themes.filter((t) => Number(t.occasionId) === Number(occasionFilter));
  }, [themes, occasionFilter]);

  // Keep activeIndex aligned when filtered list or selectedThemeId updates
  useEffect(() => {
    if (!visibleThemes.length) {
      setActiveIndex(0);
      return;
    }
    const matchIdx = visibleThemes.findIndex((t) => Number(t.id) === Number(selectedThemeId));
    if (matchIdx >= 0) {
      setActiveIndex(matchIdx);
    } else if (activeIndex >= visibleThemes.length) {
      setActiveIndex(0);
    }
  }, [visibleThemes, selectedThemeId]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const updateWidth = () => {
      const next = el.clientWidth;
      if (next > 0) setStageWidth(next);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const len = visibleThemes.length;

  const cardW = useMemo(() => {
    if (stageWidth < 400) return Math.max(196, Math.min(244, Math.round(stageWidth * 0.64)));
    if (stageWidth < 660) return Math.max(226, Math.min(268, Math.round(stageWidth * 0.54)));
    return Math.min(310, Math.round(stageWidth * 0.42));
  }, [stageWidth]);

  const cardH = stageWidth < 420 ? 276 : 300;
  const stepX = Math.round(cardW * 0.68);
  const wrapCards = len >= 3;

  const stepTo = (nextIdx) => {
    if (!len) return;
    if (wrapCards) {
      setActiveIndex(((nextIdx % len) + len) % len);
    } else {
      setActiveIndex(Math.max(0, Math.min(len - 1, nextIdx)));
    }
  };

  const handlePointerDown = (e) => {
    if (len <= 1) return;
    // Let direct CTA buttons click without starting a drag immediately
    if (e.target.closest('button[data-card-action="true"]')) return;
    pointerRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      moved: false,
    };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer
    }
  };

  const handlePointerMove = (e) => {
    if (!pointerRef.current.active) return;
    const dx = e.clientX - pointerRef.current.startX;
    if (Math.abs(dx) > 6) {
      pointerRef.current.moved = true;
    }
    setDragX(dx);
  };

  const finishDrag = (e) => {
    if (!pointerRef.current.active) return;
    const dx = e.clientX - pointerRef.current.startX;
    const wasDrag = pointerRef.current.moved;
    pointerRef.current.active = false;
    setIsDragging(false);
    setDragX(0);
    if (!wasDrag || len <= 1) return;

    const shiftSteps = Math.round(-dx / Math.max(85, stepX * 0.72));
    if (shiftSteps !== 0) {
      stepTo(activeIndex + shiftSteps);
    } else if (Math.abs(dx) > 36) {
      stepTo(activeIndex + (dx < 0 ? 1 : -1));
    }
  };

  const virtualIdx = len > 1 ? activeIndex - dragX / Math.max(1, stepX) : 0;
  const centerTheme = visibleThemes[activeIndex] || null;

  return (
    <div className="space-y-4">
      {/* Occasion Scope Strip (General across all occasions by default) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scrollbar">
        <button
          type="button"
          onClick={() => setOccasionFilter('ALL')}
          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            occasionFilter === 'ALL'
              ? 'bg-amber-400 text-slate-950 shadow-sm'
              : 'border border-slate-200 dark:border-white/15 hover:border-amber-400/50'
          }`}
        >
          All Templates ({themes.length})
        </button>
        {occasions.map((occ) => (
          <button
            key={occ.id}
            type="button"
            onClick={() => setOccasionFilter(String(occ.id))}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              String(occasionFilter) === String(occ.id)
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'border border-slate-200 dark:border-white/15 hover:border-amber-400/50'
            }`}
          >
            {occ.name}
          </button>
        ))}
      </div>

      {/* Floating Bidirectional Coverflow Stage */}
      {len === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-white/10 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          No templates matched this filter. Switch to All Templates above to browse all designs.
        </div>
      ) : (
        <div className="relative select-none">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') stepTo(activeIndex - 1);
              if (e.key === 'ArrowRight') stepTo(activeIndex + 1);
            }}
            tabIndex={0}
            aria-label="Draggable greeting template carousel"
            className="relative w-full overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/10 bg-gradient-to-b from-white/5 to-black/20 touch-pan-y cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-amber-400/40"
            style={{ height: cardH + 46, perspective: '1100px' }}
          >
            {visibleThemes.map((t, idx) => {
              let rel = idx - virtualIdx;
              if (wrapCards) {
                while (rel > len / 2) rel -= len;
                while (rel < -len / 2) rel += len;
              }
              const absRel = Math.abs(rel);
              if (absRel > 2.35) return null;

              const tx = rel * stepX;
              const scale = Math.max(0.58, 1 - absRel * 0.21);
              const rotateY = Math.max(-24, Math.min(24, -rel * 16));
              const opacity = absRel > 2.1 ? 0 : Math.max(0.28, 1 - absRel * 0.32);
              const zIndex = 30 - Math.round(absRel * 10);
              const isCenter = idx === activeIndex && !isDragging;
              const isApplied = Number(selectedThemeId) === Number(t.id);

              const cfg = parseThemeConfig(t.configJson);
              const light = isLightColor(cfg.bg);

              return (
                <div
                  key={t.id}
                  onClick={() => {
                    if (pointerRef.current.moved) return;
                    if (idx !== activeIndex) {
                      stepTo(idx);
                    } else {
                      onSelectTheme(t);
                    }
                  }}
                  style={{
                    width: cardW,
                    height: cardH,
                    left: '50%',
                    top: '50%',
                    zIndex,
                    opacity,
                    transform: `translate(-50%, -50%) translateX(${tx}px) scale(${scale}) rotateY(${rotateY}deg)`,
                    transition: isDragging
                      ? 'none'
                      : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease',
                    background: cfg.bgGradient || cfg.bg,
                    color: light ? '#0f172a' : '#f8fafc',
                  }}
                  className={`absolute overflow-hidden rounded-3xl border p-4 sm:p-5 text-left flex flex-col justify-between shadow-2xl ${
                    isApplied
                      ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-glow'
                      : isCenter
                      ? 'border-white/35'
                      : 'border-white/15'
                  }`}
                >
                  <OccasionMotifOverlay cfg={cfg} compact />

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border backdrop-blur-sm"
                      style={{ borderColor: `${cfg.accent}77`, color: cfg.accent }}
                    >
                      {t.occasionName} • {t.experienceType}
                    </span>
                    {isApplied && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                        <Check className="h-3 w-3" /> Selected
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 space-y-1.5 my-auto py-2">
                    <h3 className="text-xl sm:text-2xl font-bold leading-tight" style={{ fontFamily: cfg.font }}>
                      {t.name}
                    </h3>
                    <p className="text-xs opacity-85 line-clamp-2 font-sans">
                      {t.description}
                    </p>
                    <div className="pt-1 flex flex-wrap gap-1 text-[10px] font-sans">
                      <span className="rounded bg-black/30 px-2 py-0.5 text-white backdrop-blur-sm">
                        3D: {cfg.scene3d}
                      </span>
                      <span className="rounded bg-black/30 px-2 py-0.5 text-white backdrop-blur-sm">
                        {cfg.cardStyle}
                      </span>
                    </div>
                  </div>

                  <div className="relative z-10 pt-1">
                    {isCenter ? (
                      <button
                        type="button"
                        data-card-action="true"
                        onClick={() => onSelectTheme(t)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 shadow-md hover:bg-amber-300 transition"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {isApplied ? 'Continue with Template' : 'Use This Template'}
                      </button>
                    ) : (
                      <span className="inline-block text-[11px] font-semibold opacity-80">
                        Tap to center →
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Left / Right Floating Navigation Arrows */}
            {len > 1 && (
              <>
                <button
                  type="button"
                  data-card-action="true"
                  onClick={() => stepTo(activeIndex - 1)}
                  aria-label="Previous template"
                  className="absolute left-2.5 top-1/2 z-40 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-md hover:bg-amber-400 hover:text-slate-950 transition shadow-lg"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  data-card-action="true"
                  onClick={() => stepTo(activeIndex + 1)}
                  aria-label="Next template"
                  className="absolute right-2.5 top-1/2 z-40 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-md hover:bg-amber-400 hover:text-slate-950 transition shadow-lg"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Hand className="h-3.5 w-3.5 text-amber-400" /> Drag left or right to float between templates
            </span>
            <span>
              {centerTheme ? `${activeIndex + 1} of ${len} • ${centerTheme.name}` : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
