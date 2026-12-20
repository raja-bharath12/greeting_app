import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, Sparkles, Maximize2, Film } from 'lucide-react';
import { PHOTO_FILTERS, resolvePhotoFitMode } from '../../utils/themeUtils';
import { resolveMediaUrl } from '../../services/api';
import { useStopAudioOnLeave } from '../../hooks/useStopAudioOnLeave';

const SPEED_DURATIONS = {
  gentle: 1.45,
  normal: 1.0,
  lively: 0.65,
};

// Exact row-packed spans on a 6-col desktop grid for counts 1..10 so zero holes remain
const BENTO_SPAN_MAP = {
  1: ['col-span-6 h-72 sm:h-80'],
  2: ['col-span-6 sm:col-span-3 h-60', 'col-span-6 sm:col-span-3 h-60'],
  3: ['col-span-6 h-64', 'col-span-3 h-52', 'col-span-3 h-52'],
  4: ['col-span-3 h-52', 'col-span-3 h-52', 'col-span-3 h-52', 'col-span-3 h-52'],
  5: ['col-span-3 h-56', 'col-span-3 h-56', 'col-span-6 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48'],
  6: ['col-span-6 sm:col-span-4 h-60', 'col-span-6 sm:col-span-2 h-60', 'col-span-3 h-52', 'col-span-3 h-52', 'col-span-3 h-52', 'col-span-3 h-52'],
  7: ['col-span-6 sm:col-span-4 h-60', 'col-span-6 sm:col-span-2 h-60', 'col-span-6 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 h-52', 'col-span-3 h-52'],
  8: ['col-span-3 h-56', 'col-span-3 h-56', 'col-span-6 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-6 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48'],
  9: ['col-span-6 sm:col-span-4 h-60', 'col-span-6 sm:col-span-2 h-60', 'col-span-3 h-52', 'col-span-3 h-52', 'col-span-6 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 h-52', 'col-span-3 h-52'],
  10: ['col-span-6 sm:col-span-4 h-60', 'col-span-6 sm:col-span-2 h-60', 'col-span-6 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 h-52', 'col-span-3 h-52', 'col-span-6 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48', 'col-span-3 sm:col-span-2 h-48'],
};

function getPhotoFilterCss(filterPreset) {
  return PHOTO_FILTERS.find((f) => f.id === filterPreset)?.css || 'none';
}

function getMotionVariants(motionMode, speedMult, idx, reducedMotion, layoutMode) {
  const delay = Math.min(0.45, idx * 0.06 * speedMult);
  const dur = 0.55 * speedMult;
  const baseTilt = layoutMode === 'polaroid-scatter' || motionMode === 'polaroid-drop'
    ? (idx % 2 === 0 ? -2.4 : 2.2)
    : 0;

  if (reducedMotion || motionMode === 'calm-still') {
    return {
      initial: { opacity: 0, rotate: baseTilt },
      whileInView: { opacity: 1, rotate: baseTilt },
      transition: { duration: 0.3, delay: Math.min(0.2, idx * 0.03) },
      whileHover: undefined,
      ambientFloat: false,
    };
  }

  switch (motionMode) {
    case 'float-drift':
      return {
        initial: { opacity: 0, y: 26, rotate: baseTilt },
        whileInView: { opacity: 1, y: 0, rotate: baseTilt },
        transition: { duration: dur, delay, ease: 'easeOut' },
        whileHover: { scale: 1.03, y: -4 },
        ambientFloat: true,
      };
    case 'tilt-3d':
      return {
        initial: { opacity: 0, scale: 0.92, rotateX: 10, rotate: baseTilt },
        whileInView: { opacity: 1, scale: 1, rotateX: 0, rotate: baseTilt },
        transition: { duration: dur, delay, ease: 'easeOut' },
        whileHover: { scale: 1.04, rotateY: idx % 2 === 0 ? 5 : -5, rotateX: -3 },
        ambientFloat: false,
      };
    case 'polaroid-drop':
      return {
        initial: { opacity: 0, y: -38, scale: 1.08, rotate: idx % 2 === 0 ? -9 : 9 },
        whileInView: { opacity: 1, y: 0, scale: 1, rotate: idx % 2 === 0 ? -2.8 : 2.5 },
        transition: { type: 'spring', stiffness: Math.round(170 / speedMult), damping: 16, delay },
        whileHover: { scale: 1.04, rotate: 0 },
        ambientFloat: false,
      };
    case 'flip-reveal':
      return {
        initial: { opacity: 0, rotateY: idx % 2 === 0 ? -65 : 65, scale: 0.92 },
        whileInView: { opacity: 1, rotateY: 0, scale: 1 },
        transition: { duration: dur * 1.15, delay, ease: 'easeOut' },
        whileHover: { scale: 1.03 },
        ambientFloat: false,
      };
    case 'fade-rise':
    default:
      return {
        initial: { opacity: 0, y: 34, scale: 0.96, rotate: baseTilt },
        whileInView: { opacity: 1, y: 0, scale: 1, rotate: baseTilt },
        transition: { duration: dur, delay, ease: 'easeOut' },
        whileHover: { scale: 1.03 },
        ambientFloat: false,
      };
  }
}

function PhotoMotionTile({
  photo,
  idx,
  cfg,
  speedMult,
  reducedMotion,
  layoutMode,
  frameClass,
  imageHeightClass = 'aspect-[4/3]',
  wrapperClassName = '',
  compact = false,
  onOpenLightbox,
}) {
  const mv = getMotionVariants(cfg.photoMotion || 'fade-rise', speedMult, idx, reducedMotion, layoutMode);
  const filterCss = getPhotoFilterCss(photo.filterPreset);
  const fitMode = resolvePhotoFitMode(cfg, photo.mediaUrl);
  const useContain = fitMode !== 'cover';
  const isPolaroid = layoutMode === 'polaroid-scatter' || photo.frameStyle === 'polaroid';
  const isArch = layoutMode === 'arch-gallery' || photo.frameStyle === 'arch';
  const isZoomMotion = cfg.photoMotion === 'tilt-3d';
  const resolvedUrl = resolveMediaUrl(photo.mediaUrl);

  const cardInner = (
    <div
      onClick={() => onOpenLightbox(idx)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenLightbox(idx);
        }
      }}
      className={`group relative cursor-pointer overflow-hidden shadow-xl transition-shadow hover:shadow-2xl ${frameClass}`}
      style={isArch ? { borderColor: cfg.accent } : undefined}
    >
      {photo.stickerTag && (
        <span
          className="absolute right-3 top-3 z-20 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-950 shadow-md"
          style={{ background: cfg.accent }}
        >
          {photo.stickerTag}
        </span>
      )}

      <div className="absolute left-3 top-3 z-20 rounded-full bg-black/50 p-1.5 text-white opacity-0 transition group-hover:opacity-100">
        <Maximize2 className="h-3 w-3" />
      </div>

      <div
        className={`relative w-full overflow-hidden ${imageHeightClass} ${
          isArch ? 'rounded-t-full rounded-b-xl' : 'rounded-lg'
        } ${useContain ? (isPolaroid ? 'bg-slate-900' : 'bg-black') : 'bg-black'}`}
      >
        {photo.mediaType === 'VIDEO' ? (
          <>
            {useContain && (
              <>
                <video
                  src={resolvedUrl}
                  muted
                  loop
                  autoPlay
                  playsInline
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                  style={{ filter: filterCss }}
                />
                <div className="pointer-events-none absolute inset-0 bg-black/20" aria-hidden="true" />
              </>
            )}
            <video
              src={resolvedUrl}
              muted
              loop
              autoPlay
              playsInline
              className={`relative z-[1] h-full w-full transition-transform duration-700 ${
                useContain ? 'object-contain' : 'object-cover'
              } ${isZoomMotion ? 'group-hover:scale-105' : 'group-hover:scale-[1.03]'}`}
              style={{ filter: filterCss }}
            />
            <span className="absolute left-3 bottom-3 z-20 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase text-white backdrop-blur-md">
              <Film className="h-3 w-3 text-amber-300" /> Video
            </span>
          </>
        ) : (
          <>
            {useContain && (
              <>
                <img
                  src={resolvedUrl}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                  style={{ filter: filterCss }}
                />
                <div
                  className={`pointer-events-none absolute inset-0 ${isPolaroid ? 'bg-black/10' : 'bg-black/20'}`}
                  aria-hidden="true"
                />
              </>
            )}
            <img
              src={resolvedUrl}
              alt={photo.caption || `Memory ${idx + 1}`}
              loading="lazy"
              className={`relative z-[1] h-full w-full transition-transform duration-700 ${
                useContain ? 'object-contain' : 'object-cover'
              } ${isZoomMotion ? 'group-hover:scale-105' : 'group-hover:scale-[1.03]'}`}
              style={{ filter: filterCss }}
            />
          </>
        )}

        {photo.caption && !isPolaroid && (
          <div className={`absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent ${compact ? 'p-2.5 text-xs' : 'p-3 text-xs sm:text-sm'} text-white`}>
            {photo.caption}
          </div>
        )}
      </div>

      {isPolaroid && (
        <p className="mt-2.5 text-center text-xs font-semibold text-slate-800 truncate px-1">
          {photo.caption || `Memory #${idx + 1}`}
        </p>
      )}
    </div>
  );

  return (
    <motion.div
      initial={mv.initial}
      whileInView={mv.whileInView}
      viewport={{ once: true, amount: 0.15 }}
      transition={mv.transition}
      whileHover={mv.whileHover}
      style={{ perspective: 900 }}
      className={`will-change-transform ${wrapperClassName}`}
    >
      {mv.ambientFloat ? (
        <motion.div
          animate={{ y: [0, idx % 2 === 0 ? -7 : 7, 0] }}
          transition={{ duration: 4.2 * speedMult, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.2 }}
          className={wrapperClassName}
        >
          {cardInner}
        </motion.div>
      ) : (
        cardInner
      )}
    </motion.div>
  );
}

export default function PhotoShowcaseGallery({
  photos = [],
  cfg,
  safePalette,
  reducedMotion = false,
  compact = false,
}) {
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const lightboxVideoRef = useRef(null);
  const layoutMode = cfg.photoLayout || 'polaroid-scatter';
  const speedMult = SPEED_DURATIONS[cfg.photoMotionSpeed] || 1;

  useStopAudioOnLeave(() => {
    if (lightboxVideoRef.current) {
      try {
        lightboxVideoRef.current.pause();
      } catch {
        // ignore video pause error
      }
    }
  });

  useEffect(() => {
    if (lightboxIdx === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i + 1) % photos.length);
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, photos.length]);

  if (!photos || photos.length === 0) return null;

  const bentoSpans = BENTO_SPAN_MAP[Math.min(10, photos.length)] || BENTO_SPAN_MAP[10];

  const renderLayout = () => {
    switch (layoutMode) {
      case 'bento-collage':
        return (
          <div className="grid grid-cols-6 gap-3">
            {photos.map((photo, idx) => (
              <div
                key={photo.id || idx}
                className={`${bentoSpans[idx] || 'col-span-3 h-52'} overflow-hidden rounded-2xl`}
              >
                <PhotoMotionTile
                  photo={photo}
                  idx={idx}
                  cfg={cfg}
                  speedMult={speedMult}
                  reducedMotion={reducedMotion}
                  layoutMode={layoutMode}
                  wrapperClassName="h-full"
                  frameClass="h-full rounded-2xl border border-white/20 bg-black/30"
                  imageHeightClass="h-full"
                  onOpenLightbox={setLightboxIdx}
                />
              </div>
            ))}
          </div>
        );

      case 'filmstrip-reel':
        return (
          <div className="rounded-2xl border-y-8 border-dashed border-zinc-600/80 bg-zinc-950/95 p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-widest text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <Film className="h-3.5 w-3.5" /> 35mm Memory Reel
              </span>
              <span className="opacity-70">{photos.length} Frames • Swipe or Click</span>
            </div>
            <div className="flex items-stretch gap-4 overflow-x-auto pb-2 snap-x">
              {photos.map((photo, idx) => (
                <div key={photo.id || idx} className="w-64 sm:w-80 shrink-0 snap-center">
                  <PhotoMotionTile
                    photo={photo}
                    idx={idx}
                    cfg={cfg}
                    speedMult={speedMult}
                    reducedMotion={reducedMotion}
                    layoutMode={layoutMode}
                    compact={compact}
                    frameClass="rounded-xl border-2 border-zinc-700 bg-black p-2"
                    imageHeightClass={compact ? 'h-48' : 'h-56 sm:h-64'}
                    onOpenLightbox={setLightboxIdx}
                  />
                </div>
              ))}
            </div>
          </div>
        );

      case 'arch-gallery':
        return (
          <div
            className={`grid gap-4 ${
              photos.length === 1
                ? 'mx-auto max-w-xs grid-cols-1'
                : photos.length === 2
                ? 'mx-auto max-w-2xl grid-cols-1 sm:grid-cols-2'
                : compact
                ? 'grid-cols-2'
                : 'grid-cols-2 sm:grid-cols-3'
            }`}
          >
            {photos.map((photo, idx) => (
              <PhotoMotionTile
                key={photo.id || idx}
                photo={photo}
                idx={idx}
                cfg={cfg}
                speedMult={speedMult}
                reducedMotion={reducedMotion}
                layoutMode={layoutMode}
                frameClass="rounded-t-full rounded-b-2xl border-2 bg-black/30 p-2"
                imageHeightClass="aspect-[3/4]"
                onOpenLightbox={setLightboxIdx}
              />
            ))}
          </div>
        );

      case 'timeline-zig':
        return (
          <div className="relative space-y-6 before:hidden sm:before:block before:absolute before:left-1/2 before:top-2 before:bottom-2 before:w-0.5 before:-translate-x-1/2 before:bg-gradient-to-b before:from-transparent before:via-amber-400/60 before:to-transparent">
            {photos.map((photo, idx) => {
              const isLeft = idx % 2 === 0;
              return (
                <div
                  key={photo.id || idx}
                  className={`relative grid items-center gap-4 sm:grid-cols-2 ${
                    isLeft ? '' : 'sm:[&>*:first-child]:order-2'
                  }`}
                >
                  <div>
                    <PhotoMotionTile
                      photo={photo}
                      idx={idx}
                      cfg={cfg}
                      speedMult={speedMult}
                      reducedMotion={reducedMotion}
                      layoutMode={layoutMode}
                      compact={compact}
                      frameClass="rounded-2xl border border-white/20 bg-black/30 p-1.5"
                      imageHeightClass={compact ? 'h-52' : 'aspect-[4/3]'}
                      onOpenLightbox={setLightboxIdx}
                    />
                  </div>
                  <div
                    className={`rounded-2xl border p-4 text-left backdrop-blur-[2px] ${
                      isLeft ? 'sm:text-left' : 'sm:text-right'
                    }`}
                    style={{
                      background: safePalette.safeSurface,
                      borderColor: safePalette.safeBorder,
                      color: safePalette.primaryText,
                      textShadow: safePalette.textShadow,
                    }}
                  >
                    <span
                      className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                      style={{ background: `${cfg.accent}25`, color: cfg.accent }}
                    >
                      Memory #{String(idx + 1).padStart(2, '0')}
                    </span>
                    <p className="mt-2 text-sm font-semibold">
                      {photo.caption || 'Captured moment worth keeping forever'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        );

      case 'full-page-stage':
        return (
          <div className="space-y-5">
            {photos.map((photo, idx) => (
              <PhotoMotionTile
                key={photo.id || idx}
                photo={photo}
                idx={idx}
                cfg={cfg}
                speedMult={speedMult}
                reducedMotion={reducedMotion}
                layoutMode={layoutMode}
                compact={compact}
                frameClass="w-full rounded-3xl border border-white/20 bg-black shadow-2xl overflow-hidden"
                imageHeightClass={compact ? 'h-[300px] sm:h-[360px]' : 'h-[62dvh] sm:h-[78dvh]'}
                onOpenLightbox={setLightboxIdx}
              />
            ))}
          </div>
        );

      case 'polaroid-scatter':
      default:
        return (
          <div
            className={`grid items-stretch gap-5 ${
              photos.length === 1
                ? 'mx-auto max-w-md grid-cols-1'
                : photos.length === 2
                ? 'mx-auto max-w-2xl grid-cols-1 sm:grid-cols-2'
                : compact
                ? 'grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {photos.map((photo, idx) => (
              <div key={photo.id || idx} className={idx % 2 === 1 && photos.length > 2 ? 'sm:translate-y-4' : ''}>
                <PhotoMotionTile
                  photo={photo}
                  idx={idx}
                  cfg={cfg}
                  speedMult={speedMult}
                  reducedMotion={reducedMotion}
                  layoutMode="polaroid-scatter"
                  compact={compact}
                  frameClass="rounded-xl bg-white p-2.5 pb-6 text-slate-900 shadow-2xl"
                  imageHeightClass={compact ? 'aspect-[4/3]' : 'aspect-[4/3] sm:aspect-[4/4]'}
                  onOpenLightbox={setLightboxIdx}
                />
              </div>
            ))}
          </div>
        );
    }
  };

  return (
    <section
      id="wishora-photo-gallery"
      className="pt-8 border-t border-white/15 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-left">
        <div>
          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
            style={{ color: cfg.accent }}
          >
            <Sparkles className="h-3.5 w-3.5" /> Memory Gallery ({photos.length})
          </span>
          <p className="mt-0.5 text-xs opacity-75">
            Tap any photograph to expand full-screen
          </p>
        </div>
      </div>

      {renderLayout()}

      {/* Fullscreen Tap-to-Zoom Lightbox */}
      <AnimatePresence>
        {lightboxIdx !== null && photos[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl space-y-3 text-center my-auto"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-200 px-1">
                <span className="rounded-full bg-white/10 px-3 py-1 font-semibold">
                  {lightboxIdx + 1} / {photos.length}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Close photo lightbox"
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-white hover:bg-white/25"
                >
                  <X className="h-4 w-4" /> Close
                </button>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-black">
                {photos[lightboxIdx].mediaType === 'VIDEO' ? (
                  <>
                    <video
                      src={resolveMediaUrl(photos[lightboxIdx].mediaUrl)}
                      muted
                      loop
                      autoPlay
                      playsInline
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-55"
                      style={{ filter: getPhotoFilterCss(photos[lightboxIdx].filterPreset) }}
                    />
                    <video
                      ref={lightboxVideoRef}
                      src={resolveMediaUrl(photos[lightboxIdx].mediaUrl)}
                      controls
                      autoPlay
                      playsInline
                      className="relative z-[1] mx-auto max-h-[72dvh] w-full object-contain"
                      style={{ filter: getPhotoFilterCss(photos[lightboxIdx].filterPreset) }}
                    />
                  </>
                ) : (
                  <>
                    <img
                      src={resolveMediaUrl(photos[lightboxIdx].mediaUrl)}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-55"
                      style={{ filter: getPhotoFilterCss(photos[lightboxIdx].filterPreset) }}
                    />
                    <img
                      src={resolveMediaUrl(photos[lightboxIdx].mediaUrl)}
                      alt={photos[lightboxIdx].caption || `Memory ${lightboxIdx + 1}`}
                      className="relative z-[1] mx-auto max-h-[72dvh] w-full object-contain"
                      style={{ filter: getPhotoFilterCss(photos[lightboxIdx].filterPreset) }}
                    />
                  </>
                )}

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setLightboxIdx((i) => (i - 1 + photos.length) % photos.length)}
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/65 p-2.5 text-white hover:bg-black/90"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxIdx((i) => (i + 1) % photos.length)}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/65 p-2.5 text-white hover:bg-black/90"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {(photos[lightboxIdx].caption || photos[lightboxIdx].stickerTag) && (
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-200">
                  {photos[lightboxIdx].caption && (
                    <span className="text-sm font-medium text-white">{photos[lightboxIdx].caption}</span>
                  )}
                  {photos[lightboxIdx].stickerTag && (
                    <span
                      className="rounded-full px-2.5 py-0.5 font-bold text-slate-950"
                      style={{ background: cfg.accent }}
                    >
                      {photos[lightboxIdx].stickerTag}
                    </span>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
