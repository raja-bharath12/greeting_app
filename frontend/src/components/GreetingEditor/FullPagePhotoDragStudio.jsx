import { useRef } from 'react';
import { Maximize2, Move, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { resolveMediaUrl } from '../../services/api';
import { PHOTO_FILTERS } from '../../utils/themeUtils';

const FIT_MODES = [
  { id: 'cover', label: 'Fill Full Page (Drag & Zoom)' },
  { id: 'contain', label: 'Fit Whole Photo (Uncropped)' },
  { id: 'fill', label: 'Stretch Full Page (100%)' },
];

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

export default function FullPagePhotoDragStudio({
  media = [],
  effectiveCfg,
  patchStudioConfig,
  accentColor = '#d4af37',
}) {
  const padRef = useRef(null);
  const dragRef = useRef(null);

  const activePhotoUrl = effectiveCfg.fullPagePhotoUrl || '';
  const activeFit = effectiveCfg.fullPagePhotoFit || 'cover';
  const posX = Number.isFinite(Number(effectiveCfg.fullPagePhotoPosX))
    ? Number(effectiveCfg.fullPagePhotoPosX)
    : 50;
  const posY = Number.isFinite(Number(effectiveCfg.fullPagePhotoPosY))
    ? Number(effectiveCfg.fullPagePhotoPosY)
    : 50;
  const scale = Number.isFinite(Number(effectiveCfg.fullPagePhotoScale))
    ? Number(effectiveCfg.fullPagePhotoScale)
    : 1;
  const overlay = Number.isFinite(Number(effectiveCfg.fullPagePhotoOverlay))
    ? Number(effectiveCfg.fullPagePhotoOverlay)
    : 0.45;
  const filterCss =
    PHOTO_FILTERS.find((f) => f.id === effectiveCfg.fullPagePhotoFilter)?.css || 'none';

  const handleDragStart = (e) => {
    if (!activePhotoUrl) return;
    e.preventDefault();
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPosX: posX,
      startPosY: posY,
      rect,
    };

    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture issues
      }
    }
  };

  const handleDragMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dxPct = ((e.clientX - drag.startX) / drag.rect.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / drag.rect.height) * 100;
    patchStudioConfig(
      {
        fullPagePhotoPosX: Math.round(clamp(drag.startPosX - dxPct, 0, 100)),
        fullPagePhotoPosY: Math.round(clamp(drag.startPosY - dyPct, 0, 100)),
      },
      5
    );
  };

  const handleDragEnd = () => {
    dragRef.current = null;
  };

  if (media.length === 0 && !activePhotoUrl) {
    return null;
  }

  return (
    <div className="space-y-4 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
            <Maximize2 className="h-3.5 w-3.5" /> Whole-Page Photo Backdrop (Drag to Fit Page)
          </label>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Let any photo occupy the entire greeting page background and drag it into place live.
          </p>
        </div>
        {activePhotoUrl && (
          <button
            type="button"
            onClick={() => patchStudioConfig({ fullPagePhotoUrl: '' }, 5)}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3 w-3" /> Remove Full-Page Photo
          </button>
        )}
      </div>

      {/* Quick picker thumbnails when user wants any uploaded photo to occupy the whole page */}
      {media.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {media.map((item, idx) => {
            const selected = activePhotoUrl === item.mediaUrl;
            return (
              <button
                key={idx}
                type="button"
                onClick={() =>
                  patchStudioConfig(
                    {
                      fullPagePhotoUrl: selected ? '' : item.mediaUrl,
                      fullPagePhotoFilter: item.filterPreset || 'none',
                    },
                    5
                  )
                }
                className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border transition ${
                  selected
                    ? 'border-amber-400 ring-2 ring-amber-400/60'
                    : 'border-white/15 opacity-80 hover:opacity-100'
                }`}
                title={selected ? 'Remove from whole page' : `Make Photo ${idx + 1} occupy whole page`}
              >
                <img
                  src={resolveMediaUrl(item.mediaUrl)}
                  alt={`Use photo ${idx + 1} full page`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute inset-x-0 bottom-0 bg-black/70 py-0.5 text-center text-[9px] font-bold text-white">
                  {selected ? '✓ Active Page' : `Page #${idx + 1}`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {activePhotoUrl && (
        <div className="space-y-3">
          {/* Interactive Page Drag Pad */}
          <div
            ref={padRef}
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            className="relative mx-auto aspect-[16/10] w-full max-w-md overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-black select-none touch-none cursor-grab active:cursor-grabbing shadow-xl"
          >
            <img
              src={resolveMediaUrl(activePhotoUrl)}
              alt="Full-page draggable preview"
              draggable={false}
              className={`pointer-events-none h-full w-full ${
                activeFit === 'contain'
                  ? 'object-contain'
                  : activeFit === 'fill'
                  ? 'object-fill'
                  : 'object-cover'
              }`}
              style={{
                objectPosition: `${posX}% ${posY}%`,
                transform: `scale(${scale})`,
                transformOrigin: `${posX}% ${posY}%`,
                filter: filterCss,
              }}
            />

            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: `rgba(8, 6, 14, ${overlay})` }}
            />

            {/* Subtle greeting card safe-zone reference frame */}
            <div className="pointer-events-none absolute inset-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/40 text-center text-white/85">
              <Sparkles className="h-4 w-4 mb-1" style={{ color: accentColor }} />
              <span className="text-[11px] font-bold uppercase tracking-widest">
                Recipient &amp; Greeting Safe Area
              </span>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px]">
                <Move className="h-3 w-3 text-amber-300" /> Drag photo to reposition ({posX}%, {posY}%)
              </span>
            </div>
          </div>

          {/* Full-Page Fit Mode Pills */}
          <div className="grid gap-1.5 sm:grid-cols-3">
            {FIT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => patchStudioConfig({ fullPagePhotoFit: m.id }, 5)}
                className={`rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition ${
                  activeFit === m.id
                    ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                    : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Scale & Dimmer Sliders */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-300">
                <span>Zoom / Photo Coverage</span>
                <span className="font-semibold text-amber-400">{Math.round(scale * 100)}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.05}
                value={scale}
                onChange={(e) => patchStudioConfig({ fullPagePhotoScale: Number(e.target.value) }, 5)}
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-300">
                <span>Text Contrast Dimmer</span>
                <span className="font-semibold text-amber-400">{Math.round(overlay * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.85}
                step={0.05}
                value={overlay}
                onChange={(e) => patchStudioConfig({ fullPagePhotoOverlay: Number(e.target.value) }, 5)}
                className="w-full accent-amber-400"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                patchStudioConfig(
                  { fullPagePhotoPosX: 50, fullPagePhotoPosY: 50, fullPagePhotoScale: 1, fullPagePhotoOverlay: 0.45 },
                  5
                )
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:underline"
            >
              <RotateCcw className="h-3 w-3" /> Reset Drag &amp; Zoom
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
