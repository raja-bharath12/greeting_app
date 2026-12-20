import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  Maximize2,
  Monitor,
  Move,
  Palette,
  RotateCcw,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { resolveMediaUrl } from '../../services/api';
import { PHOTO_FILTERS, getCollageGridMeta } from '../../utils/themeUtils';

const BG_CHECKBOX_MODES = [
  { id: 'default', label: '1) Default Theme', desc: 'Theme gradient, 3D scene & motifs', icon: Palette },
  { id: 'photo', label: '2) Photo Background', desc: 'Single, multi-photo slideshow or collage', icon: ImageIcon },
  { id: 'video', label: '3) Video Background', desc: 'Full-screen background video loop', icon: Film },
];

const PHOTO_BG_STYLES = [
  { id: 'single', label: 'Single Photo (Drag & Fit)' },
  { id: 'slideshow', label: 'Multiple Photos (Slideshow)' },
  { id: 'collage', label: 'Collage Background (Grid)' },
];

const FIT_MODES = [
  { id: 'smart', label: 'Smart Full Fit (Whole + Blur)' },
  { id: 'contain', label: 'Fit Whole Media (Uncropped)' },
  { id: 'cover', label: 'Fill Full Page (Drag & Zoom)' },
  { id: 'fill', label: 'Stretch Full Page (100%)' },
];

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

export default function FullPagePhotoDragStudio({
  media = [],
  effectiveCfg,
  patchStudioConfig,
  onUploadBackgroundMedia,
  onCropBackgroundPhoto,
  uploading = false,
  accentColor = '#d4af37',
}) {
  const padRef = useRef(null);
  const dragRef = useRef(null);
  const [previewAspect, setPreviewAspect] = useState('desktop');

  const bgMode = effectiveCfg.bgMode || 'default';
  const bgPhotoStyle = effectiveCfg.bgPhotoStyle || 'single';

  const cardPhotoItems = media.filter((m) => m.mediaType !== 'VIDEO');
  const cardVideoItems = media.filter((m) => m.mediaType === 'VIDEO');

  const bgCustomPhotos = Array.isArray(effectiveCfg.bgCustomPhotos) ? effectiveCfg.bgCustomPhotos : [];
  const bgCustomVideos = Array.isArray(effectiveCfg.bgCustomVideos) ? effectiveCfg.bgCustomVideos : [];

  const photoPool = useMemo(() => {
    const map = new Map();
    bgCustomPhotos.forEach((url, idx) => {
      if (url) {
        map.set(url, { url, label: `BG #${idx + 1}`, isBgOnly: true, filterPreset: effectiveCfg.fullPagePhotoFilter || 'none' });
      }
    });
    cardPhotoItems.forEach((item, idx) => {
      if (item.mediaUrl && !map.has(item.mediaUrl)) {
        map.set(item.mediaUrl, {
          url: item.mediaUrl,
          label: `Card #${idx + 1}`,
          isBgOnly: false,
          filterPreset: item.filterPreset || 'none',
        });
      }
    });
    return Array.from(map.values());
  }, [bgCustomPhotos, cardPhotoItems, effectiveCfg.fullPagePhotoFilter]);

  const videoPool = useMemo(() => {
    const map = new Map();
    bgCustomVideos.forEach((url, idx) => {
      if (url) {
        map.set(url, { url, label: `BG Vid #${idx + 1}`, isBgOnly: true });
      }
    });
    cardVideoItems.forEach((item, idx) => {
      if (item.mediaUrl && !map.has(item.mediaUrl)) {
        map.set(item.mediaUrl, { url: item.mediaUrl, label: `Vid Card #${idx + 1}`, isBgOnly: false });
      }
    });
    return Array.from(map.values());
  }, [bgCustomVideos, cardVideoItems]);

  const selectedBgPhotoUrls =
    Array.isArray(effectiveCfg.bgPhotoUrls) && effectiveCfg.bgPhotoUrls.length > 0
      ? effectiveCfg.bgPhotoUrls
      : effectiveCfg.fullPagePhotoUrl
      ? [effectiveCfg.fullPagePhotoUrl]
      : [];

  const activePhotoUrl = effectiveCfg.fullPagePhotoUrl || selectedBgPhotoUrls[0] || '';
  const activeVideoUrl = effectiveCfg.fullPageVideoUrl || '';

  const isVideoMode = bgMode === 'video';
  const posX = isVideoMode
    ? Number(effectiveCfg.fullPageVideoPosX ?? 50)
    : Number(effectiveCfg.fullPagePhotoPosX ?? 50);
  const posY = isVideoMode
    ? Number(effectiveCfg.fullPageVideoPosY ?? 50)
    : Number(effectiveCfg.fullPagePhotoPosY ?? 50);
  const scale = isVideoMode
    ? Number(effectiveCfg.fullPageVideoScale ?? 1)
    : Number(effectiveCfg.fullPagePhotoScale ?? 1);
  const overlay = isVideoMode
    ? Number(effectiveCfg.fullPageVideoOverlay ?? 0.45)
    : Number(effectiveCfg.fullPagePhotoOverlay ?? 0.45);
  const activeFit = isVideoMode
    ? effectiveCfg.fullPageVideoFit || 'smart'
    : effectiveCfg.fullPagePhotoFit || 'smart';
  const useSmartBg = activeFit === 'smart' || activeFit === 'contain';
  const previewFrameCls =
    previewAspect === 'mobile'
      ? 'aspect-[9/16] max-w-[230px]'
      : 'aspect-[16/10] max-w-md';
  const filterCss = PHOTO_FILTERS.find((f) => f.id === effectiveCfg.fullPagePhotoFilter)?.css || 'none';

  const selectBgMode = (nextMode) => {
    if (nextMode === 'default') {
      patchStudioConfig({ bgMode: 'default' }, 5);
      return;
    }
    if (nextMode === 'photo') {
      const fallbackUrls =
        selectedBgPhotoUrls.length > 0
          ? selectedBgPhotoUrls
          : photoPool[0]?.url
          ? [photoPool[0].url]
          : [];
      patchStudioConfig(
        {
          bgMode: 'photo',
          bgPhotoUrls: fallbackUrls,
          fullPagePhotoUrl: effectiveCfg.fullPagePhotoUrl || fallbackUrls[0] || '',
          fullPagePhotoFilter: effectiveCfg.fullPagePhotoFilter || photoPool[0]?.filterPreset || 'none',
        },
        5
      );
      return;
    }
    if (nextMode === 'video') {
      patchStudioConfig(
        {
          bgMode: 'video',
          fullPageVideoUrl: effectiveCfg.fullPageVideoUrl || videoPool[0]?.url || '',
        },
        5
      );
    }
  };

  const selectPhotoBgStyle = (styleId) => {
    if (styleId === 'single') {
      const first = activePhotoUrl || photoPool[0]?.url || '';
      patchStudioConfig(
        {
          bgMode: 'photo',
          bgPhotoStyle: 'single',
          fullPagePhotoUrl: first,
          bgPhotoUrls: first ? [first] : [],
        },
        5
      );
      return;
    }
    const urls =
      selectedBgPhotoUrls.length > 1
        ? selectedBgPhotoUrls
        : photoPool.length > 0
        ? photoPool.map((p) => p.url)
        : selectedBgPhotoUrls;
    patchStudioConfig(
      {
        bgMode: 'photo',
        bgPhotoStyle: styleId,
        bgPhotoUrls: urls,
        fullPagePhotoUrl: urls[0] || effectiveCfg.fullPagePhotoUrl || '',
      },
      5
    );
  };

  const togglePhotoInBg = (poolItem) => {
    if (bgPhotoStyle === 'single') {
      patchStudioConfig(
        {
          bgMode: 'photo',
          bgPhotoStyle: 'single',
          fullPagePhotoUrl: poolItem.url,
          bgPhotoUrls: [poolItem.url],
          fullPagePhotoFilter: poolItem.filterPreset || 'none',
        },
        5
      );
      return;
    }
    const exists = selectedBgPhotoUrls.includes(poolItem.url);
    const nextUrls = exists
      ? selectedBgPhotoUrls.filter((u) => u !== poolItem.url)
      : [...selectedBgPhotoUrls, poolItem.url];
    patchStudioConfig(
      {
        bgMode: 'photo',
        bgPhotoUrls: nextUrls,
        fullPagePhotoUrl: nextUrls[0] || '',
      },
      5
    );
  };

  const removeCustomBgPhoto = (urlToRemove, e) => {
    e.stopPropagation();
    const nextCustom = bgCustomPhotos.filter((u) => u !== urlToRemove);
    const nextUrls = selectedBgPhotoUrls.filter((u) => u !== urlToRemove);
    const nextSingle = effectiveCfg.fullPagePhotoUrl === urlToRemove ? (nextUrls[0] || '') : effectiveCfg.fullPagePhotoUrl;
    patchStudioConfig(
      {
        bgCustomPhotos: nextCustom,
        bgPhotoUrls: nextUrls,
        fullPagePhotoUrl: nextSingle,
      },
      5
    );
  };

  const removeCustomBgVideo = (urlToRemove, e) => {
    e.stopPropagation();
    const nextCustom = bgCustomVideos.filter((u) => u !== urlToRemove);
    const nextVideo = effectiveCfg.fullPageVideoUrl === urlToRemove ? (nextCustom[0] || cardVideoItems[0]?.mediaUrl || '') : effectiveCfg.fullPageVideoUrl;
    patchStudioConfig(
      {
        bgCustomVideos: nextCustom,
        fullPageVideoUrl: nextVideo,
      },
      5
    );
  };

  const handleDragStart = (e) => {
    const hasDraggableTarget =
      (bgMode === 'photo' && bgPhotoStyle === 'single' && activePhotoUrl) ||
      (bgMode === 'video' && activeVideoUrl);
    if (!hasDraggableTarget) return;
    e.preventDefault();
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, startPosX: posX, startPosY: posY, rect };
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
    const nextX = Math.round(clamp(drag.startPosX - dxPct, 0, 100));
    const nextY = Math.round(clamp(drag.startPosY - dyPct, 0, 100));
    if (isVideoMode) {
      patchStudioConfig({ fullPageVideoPosX: nextX, fullPageVideoPosY: nextY }, 5);
    } else {
      patchStudioConfig({ fullPagePhotoPosX: nextX, fullPagePhotoPosY: nextY }, 5);
    }
  };

  const handleDragEnd = () => {
    dragRef.current = null;
  };

  const collageMeta = getCollageGridMeta(selectedBgPhotoUrls.length || 1);

  return (
    <div className="space-y-4 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4">
      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
          <Maximize2 className="h-3.5 w-3.5" /> Greeting Page Background Mode
        </label>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          Choose with a checkbox: keep the Default Theme, upload a different Photo/Collage Background, or use a Video Background.
        </p>
      </div>

      {/* 3 Checkbox Options: 1) Default  2) Photo  3) Video */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        {BG_CHECKBOX_MODES.map((opt) => {
          const Icon = opt.icon;
          const checked = bgMode === opt.id;
          return (
            <label
              key={opt.id}
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                checked
                  ? 'border-amber-400 bg-amber-400/15 ring-1 ring-amber-400/40'
                  : 'border-slate-200 dark:border-white/10 bg-white/40 dark:bg-white/[0.02] hover:border-amber-400/40'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => selectBgMode(opt.id)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-400 accent-amber-400 focus:ring-amber-400"
              />
              <div className="min-w-0 flex-1">
                <div className={`flex items-center gap-1.5 text-xs font-bold ${checked ? 'text-amber-500 dark:text-amber-300' : ''}`}>
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </div>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                  {opt.desc}
                </p>
              </div>
            </label>
          );
        })}
      </div>

      {/* 2) PHOTO BACKGROUND CONTROLS */}
      {bgMode === 'photo' && (
        <div className="space-y-3 border-t border-amber-400/20 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                Photo Background Layout
              </span>
              <p className="text-[10px] text-slate-400">
                Upload separate background photo(s) here or reuse any card photo below.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-400/25">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : '+ Upload Different BG Photo(s)'}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (files.length && onUploadBackgroundMedia) {
                    onUploadBackgroundMedia(files, 'PHOTO');
                  }
                }}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid gap-1.5 sm:grid-cols-3">
            {PHOTO_BG_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => selectPhotoBgStyle(st.id)}
                className={`rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition ${
                  bgPhotoStyle === st.id
                    ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                    : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {photoPool.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {bgPhotoStyle === 'single'
                    ? 'Select 1 photo for the full page background:'
                    : `Check multiple photos for ${bgPhotoStyle === 'collage' ? 'collage' : 'slideshow'} (${selectedBgPhotoUrls.length} selected):`}
                </span>
                {bgPhotoStyle !== 'single' && (
                  <button
                    type="button"
                    onClick={() =>
                      patchStudioConfig(
                        {
                          bgMode: 'photo',
                          bgPhotoUrls: photoPool.map((p) => p.url),
                          fullPagePhotoUrl: photoPool[0]?.url || '',
                        },
                        5
                      )
                    }
                    className="font-semibold text-amber-400 hover:underline"
                  >
                    Select All ({photoPool.length})
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {photoPool.map((poolItem, idx) => {
                  const isSelected =
                    bgPhotoStyle === 'single'
                      ? activePhotoUrl === poolItem.url
                      : selectedBgPhotoUrls.includes(poolItem.url);
                  return (
                    <div key={poolItem.url + idx} className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => togglePhotoInBg(poolItem)}
                        className={`relative h-16 w-20 overflow-hidden rounded-xl border transition ${
                          isSelected
                            ? 'border-amber-400 ring-2 ring-amber-400/60'
                            : 'border-white/15 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={resolveMediaUrl(poolItem.url)}
                          alt={`BG option ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <span
                          className={`absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded border text-[9px] font-bold ${
                            isSelected
                              ? 'border-amber-300 bg-amber-400 text-slate-950'
                              : 'border-white/50 bg-black/60 text-transparent'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                        <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-center text-[9px] font-semibold text-white">
                          {poolItem.label}
                        </span>
                      </button>
                      {poolItem.isBgOnly && (
                        <button
                          type="button"
                          onClick={(e) => removeCustomBgPhoto(poolItem.url, e)}
                          title="Remove background-only photo"
                          className="absolute -left-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-white shadow hover:bg-rose-400"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Preview Aspect Switcher */}
          {((bgPhotoStyle === 'collage' && selectedBgPhotoUrls.length > 0) || (bgPhotoStyle === 'single' && activePhotoUrl)) && (
            <div className="flex items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewAspect('desktop')}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                  previewAspect === 'desktop'
                    ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                    : 'border-white/10 text-slate-400 hover:border-amber-400/40'
                }`}
              >
                <Monitor className="h-3 w-3" /> Desktop 16:10
              </button>
              <button
                type="button"
                onClick={() => setPreviewAspect('mobile')}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                  previewAspect === 'mobile'
                    ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                    : 'border-white/10 text-slate-400 hover:border-amber-400/40'
                }`}
              >
                <Smartphone className="h-3 w-3" /> Mobile 9:16
              </button>
            </div>
          )}

          {/* Live Stage Drag / Collage Preview */}
          {bgPhotoStyle === 'collage' && selectedBgPhotoUrls.length > 0 && (
            <div className="space-y-2">
              <div className={`relative mx-auto ${previewFrameCls} w-full overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-black shadow-xl`}>
                <div className={`grid h-full w-full gap-0.5 auto-rows-fr ${collageMeta.gridClass}`}>
                  {selectedBgPhotoUrls.slice(0, 10).map((url, idx) => (
                    <div key={idx} className={`relative overflow-hidden ${collageMeta.spanAt(idx)}`}>
                      {useSmartBg && (
                        <img
                          src={resolveMediaUrl(url)}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                          style={{ filter: filterCss }}
                        />
                      )}
                      <img
                        src={resolveMediaUrl(url)}
                        alt={`Collage tile ${idx + 1}`}
                        className={`relative z-[1] h-full w-full ${useSmartBg ? 'object-contain' : 'object-cover'}`}
                        style={{ filter: filterCss }}
                      />
                    </div>
                  ))}
                </div>
                <div
                  className="pointer-events-none absolute inset-0 z-[2]"
                  style={{ background: `rgba(8, 6, 14, ${overlay})` }}
                />
                <div className="pointer-events-none absolute inset-4 z-[3] flex flex-col items-center justify-center rounded-xl border border-dashed border-white/40 text-center text-white">
                  <LayoutGrid className="h-4 w-4 mb-1" style={{ color: accentColor }} />
                  <span className="text-[11px] font-bold uppercase tracking-widest">
                    Collage Background ({selectedBgPhotoUrls.length} Photos)
                  </span>
                </div>
              </div>
            </div>
          )}

          {bgPhotoStyle === 'single' && activePhotoUrl && (
            <div
              ref={padRef}
              onPointerDown={handleDragStart}
              onPointerMove={handleDragMove}
              onPointerUp={handleDragEnd}
              onPointerCancel={handleDragEnd}
              className={`relative mx-auto ${previewFrameCls} w-full overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-black select-none touch-none cursor-grab active:cursor-grabbing shadow-xl`}
            >
              {useSmartBg && (
                <img
                  src={resolveMediaUrl(activePhotoUrl)}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                  style={{ filter: filterCss }}
                />
              )}
              <img
                src={resolveMediaUrl(activePhotoUrl)}
                alt="Single background drag preview"
                draggable={false}
                className={`pointer-events-none relative z-[1] h-full w-full ${
                  useSmartBg ? 'object-contain' : activeFit === 'fill' ? 'object-fill' : 'object-cover'
                }`}
                style={{
                  objectPosition: `${posX}% ${posY}%`,
                  transform: `scale(${scale})`,
                  transformOrigin: `${posX}% ${posY}%`,
                  filter: filterCss,
                }}
              />
              <div
                className="pointer-events-none absolute inset-0 z-[2]"
                style={{ background: `rgba(8, 6, 14, ${overlay})` }}
              />
              <div className="pointer-events-none absolute inset-4 z-[3] flex flex-col items-center justify-center rounded-xl border border-dashed border-white/40 text-center text-white/90">
                <Sparkles className="h-4 w-4 mb-1" style={{ color: accentColor }} />
                <span className="text-[11px] font-bold uppercase tracking-widest">Greeting Safe Area</span>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px]">
                  <Move className="h-3 w-3 text-amber-300" /> Drag photo to fit ({posX}%, {posY}%)
                </span>
              </div>
            </div>
          )}

          {bgPhotoStyle === 'single' && activePhotoUrl && (
            <div className="grid gap-1.5 sm:grid-cols-2">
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
          )}

          {selectedBgPhotoUrls.length > 0 && (
            <div className={`grid gap-3 ${bgPhotoStyle === 'single' ? 'sm:grid-cols-2' : ''}`}>
              {bgPhotoStyle === 'single' && (
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-300">
                    <span>Zoom / Coverage</span>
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
              )}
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
          )}

          {bgPhotoStyle === 'single' && activePhotoUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {onCropBackgroundPhoto && (
                <button
                  type="button"
                  onClick={() => onCropBackgroundPhoto(activePhotoUrl)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:underline"
                >
                  <Crop className="h-3 w-3" /> Crop Active BG Photo
                </button>
              )}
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
          )}
        </div>
      )}

      {/* 3) VIDEO BACKGROUND CONTROLS */}
      {bgMode === 'video' && (
        <div className="space-y-3 border-t border-amber-400/20 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                Full-Page Video Background
              </span>
              <p className="text-[10px] text-slate-400">
                Upload a dedicated background video without adding it to memory cards, or pick any video card.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-400/25">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : '+ Upload Different BG Video'}
              <input
                type="file"
                accept="video/*,.mp4,.mov,.webm,.m4v"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (files.length && onUploadBackgroundMedia) {
                    onUploadBackgroundMedia([files[0]], 'VIDEO');
                  }
                }}
                className="hidden"
              />
            </label>
          </div>

          {videoPool.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {videoPool.map((poolItem, idx) => {
                const selected = activeVideoUrl === poolItem.url;
                return (
                  <div key={poolItem.url + idx} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => patchStudioConfig({ bgMode: 'video', fullPageVideoUrl: poolItem.url }, 5)}
                      className={`relative h-14 w-24 overflow-hidden rounded-xl border transition ${
                        selected
                          ? 'border-amber-400 ring-2 ring-amber-400/60'
                          : 'border-white/15 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <video
                        src={resolveMediaUrl(poolItem.url)}
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-center text-[9px] font-bold text-white">
                        {selected ? '✓ Active' : poolItem.label}
                      </span>
                    </button>
                    {poolItem.isBgOnly && (
                      <button
                        type="button"
                        onClick={(e) => removeCustomBgVideo(poolItem.url, e)}
                        title="Remove background-only video"
                        className="absolute -left-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-white shadow hover:bg-rose-400"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeVideoUrl ? (
            <>
              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewAspect('desktop')}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                    previewAspect === 'desktop'
                      ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                      : 'border-white/10 text-slate-400 hover:border-amber-400/40'
                  }`}
                >
                  <Monitor className="h-3 w-3" /> Desktop 16:10
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewAspect('mobile')}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                    previewAspect === 'mobile'
                      ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                      : 'border-white/10 text-slate-400 hover:border-amber-400/40'
                  }`}
                >
                  <Smartphone className="h-3 w-3" /> Mobile 9:16
                </button>
              </div>

              <div
                ref={padRef}
                onPointerDown={handleDragStart}
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
                onPointerCancel={handleDragEnd}
                className={`relative mx-auto ${previewFrameCls} w-full overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-black select-none touch-none cursor-grab active:cursor-grabbing shadow-xl`}
              >
                {useSmartBg && (
                  <video
                    src={resolveMediaUrl(activeVideoUrl)}
                    autoPlay
                    muted
                    loop
                    playsInline
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                  />
                )}
                <video
                  src={resolveMediaUrl(activeVideoUrl)}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className={`pointer-events-none relative z-[1] h-full w-full ${
                    useSmartBg ? 'object-contain' : activeFit === 'fill' ? 'object-fill' : 'object-cover'
                  }`}
                  style={{
                    objectPosition: `${posX}% ${posY}%`,
                    transform: `scale(${scale})`,
                    transformOrigin: `${posX}% ${posY}%`,
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-0 z-[2]"
                  style={{ background: `rgba(8, 6, 14, ${overlay})` }}
                />
                <div className="pointer-events-none absolute inset-4 z-[3] flex flex-col items-center justify-center rounded-xl border border-dashed border-white/40 text-center text-white">
                  <Film className="h-4 w-4 mb-1" style={{ color: accentColor }} />
                  <span className="text-[11px] font-bold uppercase tracking-widest">Live Video Background</span>
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px]">
                    <Move className="h-3 w-3 text-amber-300" /> Drag video focus ({posX}%, {posY}%)
                  </span>
                </div>
              </div>

              <div className="grid gap-1.5 sm:grid-cols-2">
                {FIT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => patchStudioConfig({ fullPageVideoFit: m.id }, 5)}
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

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-300">
                    <span>Video Zoom</span>
                    <span className="font-semibold text-amber-400">{Math.round(scale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2.4}
                    step={0.05}
                    value={scale}
                    onChange={(e) => patchStudioConfig({ fullPageVideoScale: Number(e.target.value) }, 5)}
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
                    onChange={(e) => patchStudioConfig({ fullPageVideoOverlay: Number(e.target.value) }, 5)}
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={effectiveCfg.fullPageVideoMuted !== false}
                  onChange={(e) => patchStudioConfig({ fullPageVideoMuted: e.target.checked }, 5)}
                  className="h-4 w-4 rounded accent-amber-400"
                />
                <span>Mute background video audio (recommended for autoplay &amp; music)</span>
              </label>
            </>
          ) : (
            <p className="rounded-xl border border-dashed border-white/15 py-5 px-4 text-center text-xs text-slate-400">
              Upload a video above (MP4, MOV, WebM up to 25MB) or pick an existing video memory card below to play it as your full-screen background.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
