import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Crop, Maximize2, RotateCw, Sparkles, X } from 'lucide-react';
import { resolveMediaUrl } from '../../services/api';
import { PHOTO_FILTERS } from '../../utils/themeUtils';

const ASPECT_PRESETS = [
  { id: 'full', label: 'Whole Photo (100%)', ratio: null },
  { id: 'free', label: 'Free Crop', ratio: null },
  { id: '1:1', label: '1:1 Square', ratio: 1 },
  { id: '4:5', label: '4:5 Portrait', ratio: 4 / 5 },
  { id: '4:3', label: '4:3 Classic', ratio: 4 / 3 },
  { id: '16:9', label: '16:9 Wide Page', ratio: 16 / 9 },
  { id: '9:16', label: '9:16 Full Page', ratio: 9 / 16 },
];

const FULL_CROP = { x: 0, y: 0, w: 100, h: 100 };
const MIN_BOX_PCT = 10;

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function buildAspectCrop(aspectRatio, naturalW, naturalH) {
  if (!aspectRatio || !naturalW || !naturalH) {
    return { ...FULL_CROP };
  }
  const pctRatio = aspectRatio * (naturalH / naturalW);
  let w = 100;
  let h = w / pctRatio;
  if (h > 100) {
    h = 100;
    w = h * pctRatio;
  }
  return {
    x: (100 - w) / 2,
    y: (100 - h) / 2,
    w,
    h,
  };
}

function rotateImageToBlobUrl(srcUrl, degrees) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const normalized = ((degrees % 360) + 360) % 360;
      const swap = normalized === 90 || normalized === 270;
      const canvas = document.createElement('canvas');
      canvas.width = swap ? img.naturalHeight : img.naturalWidth;
      canvas.height = swap ? img.naturalWidth : img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((normalized * Math.PI) / 180);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Failed to rotate image'));
            return;
          }
          resolve({
            url: URL.createObjectURL(blob),
            width: canvas.width,
            height: canvas.height,
          });
        },
        'image/jpeg',
        0.94
      );
    };
    img.onerror = () => reject(new Error('Could not decode image'));
    img.src = srcUrl;
  });
}

export default function PhotoCropModal({
  open,
  imageSrc,
  fileName = 'photo.jpg',
  filterPreset = 'none',
  isNewUpload = false,
  onClose,
  onUseFullPhoto = null,
  onApplyCrop,
}) {
  const stageRef = useRef(null);
  const dragRef = useRef(null);

  const [safeObjectUrl, setSafeObjectUrl] = useState('');
  const [displaySrc, setDisplaySrc] = useState('');
  const [naturalDims, setNaturalDims] = useState({ w: 0, h: 0 });
  const [rotation, setRotation] = useState(0);
  const [aspectId, setAspectId] = useState('full');
  const [crop, setCrop] = useState(FULL_CROP);
  const [exporting, setExporting] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!open || !imageSrc) return undefined;
    let active = true;
    let createdBaseUrl = '';

    setRotation(0);
    setAspectId('full');
    setCrop(FULL_CROP);
    setLoadError('');
    setNaturalDims({ w: 0, h: 0 });

    const loadSafeBlob = async () => {
      const resolved = resolveMediaUrl(imageSrc);
      if (resolved.startsWith('blob:') || resolved.startsWith('data:')) {
        if (active) setSafeObjectUrl(resolved);
        return;
      }
      try {
        const res = await fetch(resolved);
        if (!res.ok) throw new Error('Fetch failed');
        const blob = await res.blob();
        createdBaseUrl = URL.createObjectURL(blob);
        if (active) setSafeObjectUrl(createdBaseUrl);
      } catch {
        if (active) setSafeObjectUrl(resolved);
      }
    };

    loadSafeBlob();
    return () => {
      active = false;
      if (createdBaseUrl) URL.revokeObjectURL(createdBaseUrl);
    };
  }, [open, imageSrc]);

  useEffect(() => {
    if (!open || !safeObjectUrl) return undefined;
    let active = true;
    let rotatedUrl = '';

    if (rotation === 0) {
      setDisplaySrc(safeObjectUrl);
      return undefined;
    }

    rotateImageToBlobUrl(safeObjectUrl, rotation)
      .then((res) => {
        if (!active) {
          URL.revokeObjectURL(res.url);
          return;
        }
        rotatedUrl = res.url;
        setNaturalDims({ w: res.width, h: res.height });
        setCrop(FULL_CROP);
        setDisplaySrc(res.url);
      })
      .catch(() => {
        if (active) setDisplaySrc(safeObjectUrl);
      });

    return () => {
      active = false;
      if (rotatedUrl) URL.revokeObjectURL(rotatedUrl);
    };
  }, [open, safeObjectUrl, rotation]);

  if (!open || !imageSrc) return null;

  const activePreset = ASPECT_PRESETS.find((p) => p.id === aspectId) || ASPECT_PRESETS[0];
  const filterCss = PHOTO_FILTERS.find((f) => f.id === filterPreset)?.css || 'none';

  const selectAspectPreset = (preset) => {
    setAspectId(preset.id);
    if (preset.id === 'full') {
      setCrop({ ...FULL_CROP });
      return;
    }
    if (preset.ratio && naturalDims.w > 0 && naturalDims.h > 0) {
      setCrop(buildAspectCrop(preset.ratio, naturalDims.w, naturalDims.h));
    }
  };

  const handlePointerDown = (handle, e) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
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

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { handle, startX, startY, startCrop, rect } = drag;
    const dxPct = ((e.clientX - startX) / rect.width) * 100;
    const dyPct = ((e.clientY - startY) / rect.height) * 100;

    if (handle === 'move') {
      setCrop({
        x: clamp(startCrop.x + dxPct, 0, 100 - startCrop.w),
        y: clamp(startCrop.y + dyPct, 0, 100 - startCrop.h),
        w: startCrop.w,
        h: startCrop.h,
      });
      return;
    }

    let left = startCrop.x;
    let right = startCrop.x + startCrop.w;
    let top = startCrop.y;
    let bottom = startCrop.y + startCrop.h;

    if (handle.includes('w')) left = clamp(left + dxPct, 0, right - MIN_BOX_PCT);
    if (handle.includes('e')) right = clamp(right + dxPct, left + MIN_BOX_PCT, 100);
    if (handle.includes('n')) top = clamp(top + dyPct, 0, bottom - MIN_BOX_PCT);
    if (handle.includes('s')) bottom = clamp(bottom + dyPct, top + MIN_BOX_PCT, 100);

    let nextW = right - left;
    let nextH = bottom - top;

    if (activePreset.ratio && naturalDims.w > 0 && naturalDims.h > 0) {
      const pctRatio = activePreset.ratio * (naturalDims.h / naturalDims.w);
      if (handle === 'n' || handle === 's') {
        nextW = clamp(nextH * pctRatio, MIN_BOX_PCT, 100);
        nextH = nextW / pctRatio;
        left = clamp(startCrop.x + (startCrop.w - nextW) / 2, 0, 100 - nextW);
      } else {
        nextH = clamp(nextW / pctRatio, MIN_BOX_PCT, 100);
        nextW = nextH * pctRatio;
        if (handle.includes('w')) left = right - nextW;
        if (handle.includes('n')) top = bottom - nextH;
      }
      if (left + nextW > 100) {
        nextW = 100 - left;
        nextH = nextW / pctRatio;
      }
      if (top + nextH > 100) {
        nextH = 100 - top;
        nextW = nextH * pctRatio;
      }
    }

    setCrop({
      x: clamp(left, 0, 100 - MIN_BOX_PCT),
      y: clamp(top, 0, 100 - MIN_BOX_PCT),
      w: clamp(nextW, MIN_BOX_PCT, 100),
      h: clamp(nextH, MIN_BOX_PCT, 100),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleExport = async ({ makeFullPage = false } = {}) => {
    if (!displaySrc) return;
    setExporting(true);
    setLoadError('');
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Unable to load image for cropping.'));
        img.src = displaySrc;
      });

      const sx = Math.round((crop.x / 100) * img.naturalWidth);
      const sy = Math.round((crop.y / 100) * img.naturalHeight);
      const sw = Math.max(1, Math.round((crop.w / 100) * img.naturalWidth));
      const sh = Math.max(1, Math.round((crop.h / 100) * img.naturalHeight));

      const maxDim = 2200;
      const scale = Math.min(1, maxDim / Math.max(sw, sh));
      const outW = Math.max(1, Math.round(sw * scale));
      const outH = Math.max(1, Math.round(sh * scale));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Failed to export cropped image.'))),
          'image/jpeg',
          0.92
        );
      });

      const stem = String(fileName || 'photo').replace(/\.[^.]+$/, '');
      const croppedFile = new File([blob], `${stem}-cropped.jpg`, { type: 'image/jpeg' });
      await onApplyCrop(croppedFile, { makeFullPage });
    } catch (err) {
      setLoadError(err?.message || 'Could not crop this photograph cleanly.');
    } finally {
      setExporting(false);
    }
  };

  const outWidthPx = naturalDims.w ? Math.round((crop.w / 100) * naturalDims.w) : 0;
  const outHeightPx = naturalDims.h ? Math.round((crop.h / 100) * naturalDims.h) : 0;

  const content = (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget && !exporting) onClose?.();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-crop-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative my-auto w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-3xl border border-white/15 bg-[#13101c] p-4 sm:p-6 text-slate-100 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Crop className="h-3.5 w-3.5" /> Crop &amp; Frame Photo
            </span>
            <h2 id="photo-crop-title" className="mt-1.5 font-serif text-xl sm:text-2xl font-bold">
              Drag Handles to Get Your Required Fit
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Drag corners to crop tightly, pull all edges out for the full photo, or make it occupy the whole page.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={exporting}
            aria-label="Close photo cropper"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Aspect / Fit Presets */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {ASPECT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectAspectPreset(preset)}
                className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  aspectId === preset.id
                    ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-amber-400/40'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
          >
            <RotateCw className="h-3.5 w-3.5 text-amber-300" /> Rotate 90°
          </button>
        </div>

        {loadError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
            {loadError}
          </div>
        )}

        {/* Interactive Crop Stage */}
        <div className="flex items-center justify-center rounded-2xl border border-white/10 bg-black/60 p-3 sm:p-4 min-h-[240px]">
          <div
            ref={stageRef}
            className="relative inline-block overflow-hidden select-none touch-none rounded-lg"
          >
            {displaySrc && (
              <img
                src={displaySrc}
                alt="Crop preview"
                crossOrigin="anonymous"
                onLoad={(e) => {
                  const w = e.currentTarget.naturalWidth;
                  const h = e.currentTarget.naturalHeight;
                  setNaturalDims({ w, h });
                }}
                className="block max-h-[48dvh] max-w-full object-contain pointer-events-none"
                style={{ filter: filterCss }}
              />
            )}

            {/* Draggable Crop Selection Box */}
            <div
              onPointerDown={(e) => handlePointerDown('move', e)}
              style={{
                left: `${crop.x}%`,
                top: `${crop.y}%`,
                width: `${crop.w}%`,
                height: `${crop.h}%`,
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.62)',
              }}
              className="absolute border-2 border-amber-400 cursor-move touch-none"
            >
              {/* Rule-of-thirds guides */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-white/25" />
                <div className="border-r border-white/25" />
                <div />
              </div>

              {/* Corner Drag Handles */}
              {[
                { key: 'nw', cls: '-left-2 -top-2 cursor-nwse-resize' },
                { key: 'ne', cls: '-right-2 -top-2 cursor-nesw-resize' },
                { key: 'sw', cls: '-left-2 -bottom-2 cursor-nesw-resize' },
                { key: 'se', cls: '-right-2 -bottom-2 cursor-nwse-resize' },
              ].map((h) => (
                <div
                  key={h.key}
                  onPointerDown={(e) => handlePointerDown(h.key, e)}
                  className={`absolute h-4 w-4 rounded-full border-2 border-slate-950 bg-amber-400 shadow touch-none ${h.cls}`}
                />
              ))}

              {/* Edge Handles (active in non-locked aspect modes too) */}
              {[
                { key: 'n', cls: 'left-1/2 -top-1.5 -translate-x-1/2 h-3 w-7 cursor-ns-resize' },
                { key: 's', cls: 'left-1/2 -bottom-1.5 -translate-x-1/2 h-3 w-7 cursor-ns-resize' },
                { key: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2 h-7 w-3 cursor-ew-resize' },
                { key: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2 h-7 w-3 cursor-ew-resize' },
              ].map((h) => (
                <div
                  key={h.key}
                  onPointerDown={(e) => handlePointerDown(h.key, e)}
                  className={`absolute rounded-full border border-slate-950 bg-white/95 shadow touch-none ${h.cls}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            Selection: {Math.round(crop.w)}% × {Math.round(crop.h)}%
            {outWidthPx > 0 ? ` (${outWidthPx} × ${outHeightPx} px)` : ''}
          </span>
          <button
            type="button"
            onClick={() => {
              setAspectId('full');
              setCrop({ ...FULL_CROP });
            }}
            className="inline-flex items-center gap-1 text-amber-300 hover:underline font-semibold"
          >
            <Maximize2 className="h-3 w-3" /> Expand to Whole Photo
          </button>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1 border-t border-white/10">
          {isNewUpload && onUseFullPhoto && (
            <button
              type="button"
              disabled={exporting}
              onClick={onUseFullPhoto}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50"
            >
              Use Original Full Photo
            </button>
          )}
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport({ makeFullPage: false })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-400/15 px-4 py-2.5 text-xs font-bold text-amber-300 hover:bg-amber-400/25 disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            {exporting ? 'Saving...' : 'Save Crop & Fit'}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport({ makeFullPage: true })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {exporting ? 'Applying...' : 'Save & Occupy Whole Page'}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}
