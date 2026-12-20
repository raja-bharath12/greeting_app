import { createAtmosphereRenderer } from '../components/Animations/atmosphereEngine';
import { resolveMediaUrl } from '../services/api';
import {
  PHOTO_FILTERS,
  getSafeTextPalette,
  parseThemeConfig,
  resolvePhotoFitMode,
  safeParseJsonArray,
} from './themeUtils';

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = typeof r === 'number'
    ? [r, r, r, r]
    : [r[0] || 0, r[1] || 0, r[2] || 0, r[3] || 0];
  ctx.beginPath();
  ctx.moveTo(x + rad[0], y);
  ctx.lineTo(x + w - rad[1], y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad[1]);
  ctx.lineTo(x + w, y + h - rad[2]);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad[2], y + h);
  ctx.lineTo(x + rad[3], y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad[3]);
  ctx.lineTo(x, y + rad[0]);
  ctx.quadraticCurveTo(x, y, x + rad[0], y);
  ctx.closePath();
}

function getFilterCss(filterPreset) {
  return PHOTO_FILTERS.find((f) => f.id === filterPreset)?.css || 'none';
}

function applyCanvasFilter(ctx, filterCss) {
  if ('filter' in ctx) {
    try {
      ctx.filter = filterCss && filterCss !== 'none' ? filterCss : 'none';
    } catch {
      ctx.filter = 'none';
    }
  }
}

function wrapLines(ctx, text, maxWidth, maxLines = 12) {
  const lines = [];
  if (!text) return lines;
  for (const para of String(text).replace(/\r/g, '').split('\n')) {
    if (!para.trim()) {
      if (lines.length > 0 && lines.length < maxLines) lines.push('');
      continue;
    }
    let cur = '';
    for (const word of para.split(/\s+/)) {
      if (!word) continue;
      const cand = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(cand).width > maxWidth && cur) {
        lines.push(cur);
        if (lines.length >= maxLines) return lines;
        cur = word;
      } else {
        cur = cand;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length >= maxLines) break;
  }
  return lines;
}

function parseColorStops(stopListStr) {
  const stops = [];
  // Match hex, rgb/rgba, or hsl/hsla color followed by optional percentage
  const regex = /(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-fA-F]{3,8})\s*(\d+(?:\.\d+)?%)?/g;
  let m;
  while ((m = regex.exec(stopListStr)) !== null) {
    stops.push({
      color: m[1],
      pos: m[2] ? clamp(parseFloat(m[2]) / 100, 0, 1) : null,
    });
  }
  if (stops.length === 0) return [];
  if (stops.length === 1) return [{ color: stops[0].color, pos: 0 }, { color: stops[0].color, pos: 1 }];
  for (let i = 0; i < stops.length; i++) {
    if (stops[i].pos === null) {
      stops[i].pos = i / (stops.length - 1);
    }
  }
  return stops;
}

function buildThemeGradient(ctx, width, height, cfg, lightBg) {
  const raw = String(cfg.bgGradient || '').trim();
  if (raw.startsWith('radial-gradient(')) {
    const inner = raw.slice('radial-gradient('.length, raw.lastIndexOf(')'));
    const atMatch = inner.match(/at\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/i);
    const cx = atMatch ? (parseFloat(atMatch[1]) / 100) * width : width * 0.5;
    const cy = atMatch ? (parseFloat(atMatch[2]) / 100) * height : height * 0.35;
    const stops = parseColorStops(inner);
    if (stops.length >= 2) {
      const maxR = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
      stops.forEach((s) => g.addColorStop(s.pos, s.color));
      return g;
    }
  } else if (raw.startsWith('linear-gradient(')) {
    const inner = raw.slice('linear-gradient('.length, raw.lastIndexOf(')'));
    const degMatch = inner.match(/^\s*(-?\d+(?:\.\d+)?)deg/i);
    const deg = degMatch ? parseFloat(degMatch[1]) : 135;
    const rad = ((deg - 90) * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const halfDiag = Math.hypot(width, height) / 2;
    const cx = width / 2;
    const cy = height / 2;
    const stops = parseColorStops(inner);
    if (stops.length >= 2) {
      const g = ctx.createLinearGradient(
        cx - dx * halfDiag,
        cy - dy * halfDiag,
        cx + dx * halfDiag,
        cy + dy * halfDiag
      );
      stops.forEach((s) => g.addColorStop(s.pos, s.color));
      return g;
    }
  }
  const fallback = ctx.createLinearGradient(0, 0, width, height);
  fallback.addColorStop(0, cfg.bg || '#0f0c14');
  fallback.addColorStop(1, lightBg ? '#fef3c7' : '#1b1430');
  return fallback;
}

function drawPatternBackdrop(ctx, width, height, cfg) {
  const pattern = cfg.pattern || 'none';
  if (pattern === 'none') return;
  const accent = cfg.accent || '#d4af37';
  const secondary = cfg.secondary || accent;
  ctx.save();
  if (pattern === 'bokeh') {
    ctx.globalAlpha = 0.22;
    const orbs = [
      { x: width * 0.14, y: height * 0.18, r: Math.min(width, height) * 0.34, c: accent },
      { x: width * 0.86, y: height * 0.82, r: Math.min(width, height) * 0.38, c: secondary },
      { x: width * 0.5, y: height * 0.5, r: Math.min(width, height) * 0.28, c: accent },
    ];
    orbs.forEach((o) => {
      const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
      g.addColorStop(0, o.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (pattern === 'dots') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.14;
    for (let y = 16; y < height; y += 28) {
      for (let x = 16; x < width; x += 28) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'grid') {
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (pattern === 'stripes') {
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.08;
    ctx.lineWidth = 1.5;
    for (let i = -height; i < width + height; i += 34) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + height * 0.7, height);
      ctx.stroke();
    }
  } else if (pattern === 'waves') {
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 24) {
      ctx.lineTo(x, height * 0.8 + Math.sin((x / width) * Math.PI * 4) * 28);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function getSourceDims(el) {
  if (!el) return { w: 0, h: 0 };
  if (el.tagName === 'VIDEO') {
    return { w: el.videoWidth || 0, h: el.videoHeight || 0 };
  }
  return { w: el.naturalWidth || el.width || 0, h: el.naturalHeight || el.height || 0 };
}

/**
 * Draws an image/video inside [x, y, w, h] with exact CSS-like fit modes:
 * - 'cover'  : fills box, cropping overflow using posX/posY & zoom scale
 * - 'fill'   : stretches to fill box
 * - 'contain': shows ENTIRE media uncropped inside box
 * - 'smart'  : blurred full-bleed cover copy behind crisp uncropped 'contain' media
 */
function drawFittedMedia(ctx, el, x, y, w, h, {
  fit = 'smart',
  posX = 50,
  posY = 50,
  scale = 1,
  filterCss = 'none',
  blurBackdropAlpha = 0.75,
  bgColor = '#0b0912',
} = {}) {
  const { w: sw, h: sh } = getSourceDims(el);
  if (!sw || !sh || w <= 0 || h <= 0) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (bgColor && fit !== 'cover' && fit !== 'fill') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(x, y, w, h);
  }

  const drawCoverLayer = (extraScale = 1, extraFilter = '', alpha = 1) => {
    const imgRatio = sw / sh;
    const boxRatio = w / h;
    let dw;
    let dh;
    if (imgRatio > boxRatio) {
      dh = h * extraScale;
      dw = dh * imgRatio;
    } else {
      dw = w * extraScale;
      dh = dw / imgRatio;
    }
    const dx = x - (dw - w) * (posX / 100);
    const dy = y - (dh - h) * (posY / 100);
    ctx.save();
    ctx.globalAlpha *= alpha;
    const combinedFilter = [filterCss !== 'none' ? filterCss : '', extraFilter].filter(Boolean).join(' ');
    applyCanvasFilter(ctx, combinedFilter || 'none');
    ctx.drawImage(el, dx, dy, dw, dh);
    ctx.restore();
  };

  if (fit === 'smart') {
    drawCoverLayer(1.14, 'blur(26px)', blurBackdropAlpha);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, y, w, h);
  }

  if (fit === 'fill') {
    applyCanvasFilter(ctx, filterCss);
    ctx.drawImage(el, x, y, w, h);
  } else if (fit === 'cover') {
    drawCoverLayer(clamp(scale, 1, 2.5), '', 1);
  } else {
    // 'contain' or 'smart' foreground: NEVER crop the photo
    const imgRatio = sw / sh;
    const boxRatio = w / h;
    let dw;
    let dh;
    if (imgRatio > boxRatio) {
      dw = w;
      dh = w / imgRatio;
    } else {
      dh = h;
      dw = h * imgRatio;
    }
    dw *= clamp(scale, 1, 2.5);
    dh *= clamp(scale, 1, 2.5);
    const dx = x + (w - dw) * (posX / 100);
    const dy = y + (h - dh) * (posY / 100);
    applyCanvasFilter(ctx, filterCss);
    ctx.drawImage(el, dx, dy, dw, dh);
  }

  applyCanvasFilter(ctx, 'none');
  ctx.restore();
}

function getBentoCells(count, x, y, w, h, gap = 12) {
  const n = Math.min(6, Math.max(1, count));
  if (n === 1) return [{ x, y, w, h }];
  if (n === 2) {
    const cw = (w - gap) / 2;
    return [
      { x, y, w: cw, h },
      { x: x + cw + gap, y, w: cw, h },
    ];
  }
  if (n === 3) {
    const lw = (w - gap) * 0.56;
    const rw = w - gap - lw;
    const rh = (h - gap) / 2;
    return [
      { x, y, w: lw, h },
      { x: x + lw + gap, y, w: rw, h: rh },
      { x: x + lw + gap, y: y + rh + gap, w: rw, h: rh },
    ];
  }
  if (n === 4) {
    const cw = (w - gap) / 2;
    const ch = (h - gap) / 2;
    return [
      { x, y, w: cw, h: ch },
      { x: x + cw + gap, y, w: cw, h: ch },
      { x, y: y + ch + gap, w: cw, h: ch },
      { x: x + cw + gap, y: y + ch + gap, w: cw, h: ch },
    ];
  }
  if (n === 5) {
    const topH = (h - gap) * 0.54;
    const botH = h - gap - topH;
    const topW = (w - gap) / 2;
    const botW = (w - gap * 2) / 3;
    return [
      { x, y, w: topW, h: topH },
      { x: x + topW + gap, y, w: topW, h: topH },
      { x, y: y + topH + gap, w: botW, h: botH },
      { x: x + botW + gap, y: y + topH + gap, w: botW, h: botH },
      { x: x + (botW + gap) * 2, y: y + topH + gap, w: botW, h: botH },
    ];
  }
  const cw = (w - gap * 2) / 3;
  const ch = (h - gap) / 2;
  return [
    { x, y, w: cw, h: ch },
    { x: x + cw + gap, y, w: cw, h: ch },
    { x: x + (cw + gap) * 2, y, w: cw, h: ch },
    { x, y: y + ch + gap, w: cw, h: ch },
    { x: x + cw + gap, y: y + ch + gap, w: cw, h: ch },
    { x: x + (cw + gap) * 2, y: y + ch + gap, w: cw, h: ch },
  ];
}

function getCollageGridCells(count, width, height) {
  const n = Math.min(10, Math.max(1, count));
  const gap = 3;
  const cells = [];
  if (n === 1) return [{ x: 0, y: 0, w: width, h: height }];
  if (n === 2) {
    const cw = (width - gap) / 2;
    return [
      { x: 0, y: 0, w: cw, h: height },
      { x: cw + gap, y: 0, w: cw, h: height },
    ];
  }
  if (n === 3) {
    const cw = (width - gap) / 2;
    const ch = (height - gap) / 2;
    return [
      { x: 0, y: 0, w: cw, h: height },
      { x: cw + gap, y: 0, w: cw, h: ch },
      { x: cw + gap, y: ch + gap, w: cw, h: ch },
    ];
  }
  const cols = n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : 3;
  const rows = Math.ceil(n / cols);
  const cw = (width - gap * (cols - 1)) / cols;
  const ch = (height - gap * (rows - 1)) / rows;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    cells.push({ x: c * (cw + gap), y: r * (ch + gap), w: cw, h: ch });
  }
  return cells;
}

async function fetchSafeObjectUrl(rawUrl, revocableUrls) {
  const resolved = resolveMediaUrl(rawUrl);
  if (!resolved) return '';
  if (resolved.startsWith('blob:') || resolved.startsWith('data:')) {
    return resolved;
  }
  try {
    const res = await fetch(resolved);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    revocableUrls.push(objUrl);
    return objUrl;
  } catch {
    return resolved;
  }
}

function loadImage(rawUrl, revocableUrls) {
  return new Promise((resolve) => {
    fetchSafeObjectUrl(rawUrl, revocableUrls)
      .then((src) => {
        if (!src) {
          resolve(null);
          return;
        }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const timer = setTimeout(() => resolve(null), 9000);
        img.onload = () => {
          clearTimeout(timer);
          resolve(img);
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve(null);
        };
        img.src = src;
      })
      .catch(() => resolve(null));
  });
}

function loadVideo(rawUrl, revocableUrls) {
  return new Promise((resolve) => {
    fetchSafeObjectUrl(rawUrl, revocableUrls)
      .then((src) => {
        if (!src) {
          resolve(null);
          return;
        }
        const video = document.createElement('video');
        video.crossOrigin = 'anonymous';
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = 'auto';
        const timer = setTimeout(() => resolve(video.readyState >= 2 ? video : null), 10000);
        video.onloadeddata = () => {
          clearTimeout(timer);
          video.play().catch(() => {});
          resolve(video);
        };
        video.onerror = () => {
          clearTimeout(timer);
          resolve(null);
        };
        video.src = src;
        video.load();
      })
      .catch(() => resolve(null));
  });
}

async function setupMixedAudioStream(greeting, totalSec, revocableUrls) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return { tracks: [], cleanup: () => {} };

  const musicRaw = greeting?.customMusicUrl || greeting?.musicAudioUrl || '';
  const voiceRaw =
    greeting?.customVoiceUrl ||
    (greeting?.voiceAudioUrl && !String(greeting.voiceAudioUrl).includes('-dev-chime')
      ? greeting.voiceAudioUrl
      : '');

  if (!musicRaw && !voiceRaw) return { tracks: [], cleanup: () => {} };

  let audioCtx;
  const startedSources = [];
  const cleanup = () => {
    startedSources.forEach((s) => {
      try {
        s.stop();
      } catch {
        // ignore stop errors
      }
    });
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
  };

  try {
    audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    const dest = audioCtx.createMediaStreamDestination();

    const loadBuffer = async (rawUrl) => {
      if (!rawUrl) return null;
      try {
        const resolved = await fetchSafeObjectUrl(rawUrl, revocableUrls);
        const res = await fetch(resolved);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        return await audioCtx.decodeAudioData(arr);
      } catch {
        return null;
      }
    };

    const [musicBuf, voiceBuf] = await Promise.all([
      loadBuffer(musicRaw),
      loadBuffer(voiceRaw),
    ]);

    if (!musicBuf && !voiceBuf) {
      cleanup();
      return { tracks: [], cleanup: () => {} };
    }

    const now = audioCtx.currentTime + 0.05;
    if (musicBuf) {
      const mSrc = audioCtx.createBufferSource();
      mSrc.buffer = musicBuf;
      mSrc.loop = true;
      const startSec = Number(greeting?.musicStartSec || 0);
      const clipDur = Number(greeting?.musicDurationSec || 0);
      const safeStart = startSec > 0 && startSec < musicBuf.duration ? startSec : 0;
      if (safeStart > 0) {
        mSrc.loopStart = safeStart;
      }
      if (clipDur > 0 && safeStart + clipDur <= musicBuf.duration) {
        mSrc.loopEnd = safeStart + clipDur;
      }
      const mGain = audioCtx.createGain();
      mGain.gain.setValueAtTime(voiceBuf ? 0.35 : 0.85, now);
      mSrc.connect(mGain);
      mGain.connect(dest);
      mSrc.start(now, safeStart);
      mSrc.stop(now + totalSec + 0.5);
      startedSources.push(mSrc);
    }

    if (voiceBuf) {
      const vSrc = audioCtx.createBufferSource();
      vSrc.buffer = voiceBuf;
      const vGain = audioCtx.createGain();
      vGain.gain.setValueAtTime(1.0, now + 0.6);
      vSrc.connect(vGain);
      vGain.connect(dest);
      // Start voice shortly after title enters so it pairs naturally with the message card
      vSrc.start(now + Math.min(2.2, totalSec * 0.15));
      startedSources.push(vSrc);
    }

    return { tracks: dest.stream.getAudioTracks(), cleanup };
  } catch {
    cleanup();
    return { tracks: [], cleanup: () => {} };
  }
}

function drawStyledCard(ctx, x, y, w, h, cfg, palette, radius = 28) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = palette.lightBg ? 'rgba(255,255,255,0.68)' : 'rgba(10,8,18,0.52)';
  ctx.fill();

  const accent = cfg.accent || '#d4af37';
  const secondary = cfg.secondary || accent;
  if (cfg.cardStyle === 'royal-frame') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    roundRectPath(ctx, x + 10, y + 10, w - 20, h - 20, Math.max(8, radius - 8));
    ctx.strokeStyle = `${secondary}88`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (cfg.cardStyle === 'neon-cyber') {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (cfg.cardStyle === 'polaroid') {
    ctx.strokeStyle = palette.lightBg ? 'rgba(15,23,42,0.35)' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (cfg.cardStyle === 'parchment') {
    ctx.fillStyle = palette.lightBg ? 'rgba(254,243,199,0.55)' : 'rgba(120,53,15,0.22)';
    ctx.fill();
    ctx.strokeStyle = palette.lightBg ? 'rgba(120,53,15,0.35)' : 'rgba(253,230,138,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.strokeStyle = `${accent}88`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCaptionPill(ctx, caption, cx, bottomY, maxW, fontFamily) {
  if (!caption) return;
  ctx.save();
  ctx.font = `600 18px "${fontFamily}", system-ui, sans-serif`;
  const clipped = caption.length > 68 ? `${caption.slice(0, 67)}…` : caption;
  const tw = Math.min(maxW - 36, ctx.measureText(clipped).width);
  const pw = tw + 34;
  const ph = 34;
  roundRectPath(ctx, cx - pw / 2, bottomY - ph, pw, ph, 17);
  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clipped, cx, bottomY - ph / 2 + 1, tw);
  ctx.restore();
}

function drawStickerTag(ctx, stickerTag, rightX, topY, accent, fontFamily) {
  if (!stickerTag) return;
  ctx.save();
  ctx.font = `700 13px "${fontFamily}", system-ui, sans-serif`;
  const label = String(stickerTag).toUpperCase().slice(0, 22);
  const tw = ctx.measureText(label).width;
  const pw = tw + 22;
  const ph = 24;
  roundRectPath(ctx, rightX - pw, topY, pw, ph, 12);
  ctx.fillStyle = accent || '#d4af37';
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rightX - pw / 2, topY + ph / 2 + 0.5);
  ctx.restore();
}

function drawSinglePhotoFrame(ctx, item, x, y, w, h, {
  cfg,
  layoutMode,
  fontFamily,
  tiltDeg = 0,
}) {
  if (!item?.element) return;
  const isPolaroid = layoutMode === 'polaroid-scatter' || item.frameStyle === 'polaroid';
  const isArch = layoutMode === 'arch-gallery' || item.frameStyle === 'arch';
  const isFilm = layoutMode === 'filmstrip-reel' || item.frameStyle === 'film-strip';
  const fitMode = resolvePhotoFitMode(cfg, item.mediaUrl);
  const filterCss = getFilterCss(item.filterPreset);

  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);
  if (tiltDeg) ctx.rotate((tiltDeg * Math.PI) / 180);
  const lx = -w / 2;
  const ly = -h / 2;

  ctx.shadowColor = 'rgba(0,0,0,0.48)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;

  if (isPolaroid) {
    roundRectPath(ctx, lx, ly, w, h, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const pad = 12;
    const capH = 42;
    const ix = lx + pad;
    const iy = ly + pad;
    const iw = w - pad * 2;
    const ih = h - pad - capH;
    ctx.save();
    roundRectPath(ctx, ix, iy, iw, ih, 8);
    ctx.clip();
    drawFittedMedia(ctx, item.element, ix, iy, iw, ih, {
      fit: fitMode === 'cover' ? 'cover' : 'smart',
      filterCss,
      blurBackdropAlpha: 0.72,
      bgColor: '#0f172a',
    });
    ctx.restore();
    ctx.fillStyle = '#1e293b';
    ctx.font = `600 15px "${fontFamily}", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = (item.caption || 'Memory').slice(0, 42);
    ctx.fillText(label, 0, ly + h - capH / 2, iw - 8);
    drawStickerTag(ctx, item.stickerTag, ix + iw - 10, iy + 10, cfg.accent, fontFamily);
  } else if (isArch) {
    const rTop = Math.min(w / 2, h * 0.45);
    const drawArchPath = (ax, ay, aw, ah, rt) => {
      ctx.beginPath();
      ctx.moveTo(ax, ay + ah - 18);
      ctx.lineTo(ax, ay + rt);
      ctx.arc(ax + aw / 2, ay + rt, aw / 2, Math.PI, 0, false);
      ctx.lineTo(ax + aw, ay + ah - 18);
      ctx.quadraticCurveTo(ax + aw, ay + ah, ax + aw - 18, ay + ah);
      ctx.lineTo(ax + 18, ay + ah);
      ctx.quadraticCurveTo(ax, ay + ah, ax, ay + ah - 18);
      ctx.closePath();
    };
    drawArchPath(lx, ly, w, h, rTop);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.strokeStyle = cfg.accent || '#d4af37';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.save();
    drawArchPath(lx + 8, ly + 8, w - 16, h - 16, Math.max(12, rTop - 8));
    ctx.clip();
    drawFittedMedia(ctx, item.element, lx + 8, ly + 8, w - 16, h - 16, {
      fit: fitMode === 'cover' ? 'cover' : 'smart',
      filterCss,
      blurBackdropAlpha: 0.75,
      bgColor: '#0b0912',
    });
    if (item.caption) {
      drawCaptionPill(ctx, item.caption, 0, ly + h - 22, w - 28, fontFamily);
    }
    ctx.restore();
    drawStickerTag(ctx, item.stickerTag, lx + w - 18, ly + rTop * 0.55, cfg.accent, fontFamily);
  } else {
    const pad = isFilm ? 10 : 0;
    roundRectPath(ctx, lx, ly, w, h, isFilm ? 12 : 20);
    ctx.fillStyle = isFilm ? '#09090b' : 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.strokeStyle = isFilm ? '#52525b' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = isFilm ? 3 : 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.save();
    roundRectPath(ctx, lx + pad, ly + pad, w - pad * 2, h - pad * 2, isFilm ? 8 : 18);
    ctx.clip();
    drawFittedMedia(ctx, item.element, lx + pad, ly + pad, w - pad * 2, h - pad * 2, {
      fit: fitMode === 'cover' ? 'cover' : 'smart',
      filterCss,
      blurBackdropAlpha: 0.75,
      bgColor: '#0b0912',
    });
    if (item.caption) {
      drawCaptionPill(ctx, item.caption, 0, ly + h - pad - 14, w - pad * 2 - 16, fontFamily);
    }
    ctx.restore();
    drawStickerTag(ctx, item.stickerTag, lx + w - pad - 14, ly + pad + 14, cfg.accent, fontFamily);
  }

  ctx.restore();
}

function buildPhotoScenes(mediaItems, layoutMode, isVertical) {
  if (!mediaItems.length) return [];
  const scenes = [];
  if (layoutMode === 'full-page-stage' || layoutMode === 'carousel-classic') {
    mediaItems.forEach((item, idx) => {
      scenes.push({ kind: 'photo-single', items: [item], idx, duration: 3.4 });
    });
    return scenes;
  }
  if (layoutMode === 'filmstrip-reel') {
    const dur = clamp(mediaItems.length * 2.2 + 1.8, 4.5, 16);
    scenes.push({ kind: 'photo-filmstrip', items: mediaItems, duration: dur });
    return scenes;
  }
  if (layoutMode === 'timeline-zig') {
    mediaItems.forEach((item, idx) => {
      scenes.push({ kind: 'photo-timeline', items: [item], idx, duration: 3.4 });
    });
    return scenes;
  }
  if (layoutMode === 'bento-collage') {
    const perPage = isVertical ? 4 : 6;
    for (let i = 0; i < mediaItems.length; i += perPage) {
      const slice = mediaItems.slice(i, i + perPage);
      scenes.push({ kind: 'photo-bento', items: slice, duration: slice.length > 2 ? 4.8 : 3.8 });
    }
    return scenes;
  }
  if (layoutMode === 'arch-gallery') {
    const perPage = isVertical ? 2 : Math.min(3, mediaItems.length);
    for (let i = 0; i < mediaItems.length; i += perPage) {
      scenes.push({ kind: 'photo-arch', items: mediaItems.slice(i, i + perPage), duration: 4.0 });
    }
    return scenes;
  }
  // polaroid-scatter default
  const perPage = isVertical ? 2 : mediaItems.length === 1 ? 1 : mediaItems.length === 2 ? 2 : 3;
  for (let i = 0; i < mediaItems.length; i += perPage) {
    scenes.push({ kind: 'photo-polaroid', items: mediaItems.slice(i, i + perPage), startIdx: i, duration: 4.0 });
  }
  return scenes;
}

/**
 * Browser-side HTML5 Canvas + MediaRecorder video exporter that mirrors the live greeting:
 *  - Exact theme background (gradient, pattern, single/slideshow/collage photo, or live video)
 *  - Exact 3D atmosphere via shared atmosphereEngine.js (all 30 scenes)
 *  - Full uncropped photos/videos arranged per the user's selected photoLayout
 *  - Mixed background music + voice narration via Web Audio API
 */
export async function recordGreetingCanvasVideo(greeting, onProgressOrOptions) {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error('This browser does not support offline video recording.');
  }

  const options =
    typeof onProgressOrOptions === 'function'
      ? { onProgress: onProgressOrOptions }
      : onProgressOrOptions || {};
  const onProgress = options.onProgress || null;
  const aspectRatio = options.aspectRatio || greeting?.videoAspectRatio || '16:9';
  const isVertical = aspectRatio === '9:16';
  const width = isVertical ? 720 : 1280;
  const height = isVertical ? 1280 : 720;

  const cfg = parseThemeConfig(greeting?.customThemeConfigJson || greeting?.themeConfigJson);
  const palette = getSafeTextPalette(cfg);
  const fontFamily = cfg.font || 'Playfair Display';
  const layoutMode = cfg.photoLayout || 'polaroid-scatter';
  const revocableUrls = [];
  const activeVideos = [];
  let audioCleanup = () => {};

  const cleanupAll = () => {
    audioCleanup();
    activeVideos.forEach((v) => {
      try {
        v.pause();
        v.removeAttribute('src');
        v.load();
      } catch {
        // ignore video cleanup errors
      }
    });
    revocableUrls.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch {
        // ignore revoke errors
      }
    });
  };

  try {
    if (onProgress) onProgress(4, 'Loading theme fonts, photos & 3D scene...');
    if (document?.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
    }

    // Load background media (photo(s) or video)
    const rawBgPhotoUrls =
      Array.isArray(cfg.bgPhotoUrls) && cfg.bgPhotoUrls.length > 0
        ? cfg.bgPhotoUrls
        : cfg.fullPagePhotoUrl
        ? [cfg.fullPagePhotoUrl]
        : [];
    const bgPhotoImages =
      cfg.bgMode === 'photo' && rawBgPhotoUrls.length > 0
        ? (await Promise.all(rawBgPhotoUrls.slice(0, 10).map((u) => loadImage(u, revocableUrls)))).filter(Boolean)
        : [];
    const bgVideoEl =
      cfg.bgMode === 'video' && cfg.fullPageVideoUrl
        ? await loadVideo(cfg.fullPageVideoUrl, revocableUrls)
        : null;
    if (bgVideoEl) activeVideos.push(bgVideoEl);

    // Load all memory photos & videos
    const rawMedia = (greeting?.media || []).filter((m) => m?.mediaType !== 'AUDIO' && m?.mediaUrl);
    const loadedMedia = (
      await Promise.all(
        rawMedia.map(async (m) => {
          const isVid = String(m.mediaType || '').toUpperCase() === 'VIDEO';
          const element = isVid
            ? await loadVideo(m.mediaUrl, revocableUrls)
            : await loadImage(m.mediaUrl, revocableUrls);
          if (isVid && element) activeVideos.push(element);
          return element ? { ...m, element, isVideo: isVid } : null;
        })
      )
    ).filter(Boolean);

    const chapters = safeParseJsonArray(greeting?.chaptersJson, []);
    const stickers = safeParseJsonArray(greeting?.stickersJson, []);
    const message =
      greeting?.message ||
      'Wishing you a celebration overflowing with joy, love, and unforgettable memories.';
    const occasion = (greeting?.occasionName || 'CELEBRATION').toUpperCase();
    const relationship = greeting?.relationship ? `FOR MY ${String(greeting.relationship).toUpperCase()}` : 'ESPECIALLY FOR YOU';
    const recipient = greeting?.recipientName || 'Dear Friend';
    const sender = greeting?.senderName || 'Someone Special';
    const secret = greeting?.secretMessage || '';

    // Build scene timeline matching the greeting flow
    const scenes = [];
    scenes.push({ kind: 'title', duration: 3.2 });
    scenes.push({ kind: 'message', duration: clamp(message.length / 42 + 2.8, 4.2, 8.0) });
    scenes.push(...buildPhotoScenes(loadedMedia, layoutMode, isVertical));
    if (chapters.length > 0) {
      scenes.push({ kind: 'chapters', items: chapters.slice(0, isVertical ? 4 : 3), duration: 4.0 });
    }
    if (secret) {
      scenes.push({ kind: 'secret', duration: 3.6 });
    }
    scenes.push({ kind: 'closing', duration: 3.2 });

    let cursor = 0;
    scenes.forEach((s) => {
      s.start = cursor;
      s.end = cursor + s.duration;
      cursor = s.end;
    });
    const totalSec = cursor;
    const totalMs = totalSec * 1000;

    // Setup canvas + exact 3D atmosphere engine
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const themeGrad = buildThemeGradient(ctx, width, height, cfg, palette.lightBg);
    const atmosphere = createAtmosphereRenderer({
      accentColor: cfg.accent,
      secondaryColor: cfg.secondary,
      scene3d: cfg.scene3d || 'aurora',
      atmosphereSpeed: cfg.atmosphereSpeed || 'balanced',
      atmosphereGlow: cfg.atmosphereGlow || 'studio',
      motionIntensity: cfg.motionIntensity || 'normal',
      lightBg: palette.lightBg,
      width,
      height,
    });

    // Mix music + voice audio into stream if present
    const audioResult = await setupMixedAudioStream(greeting, totalSec, revocableUrls);
    audioCleanup = audioResult.cleanup;

    const canvasStream = canvas.captureStream(30);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...audioResult.tracks,
    ]);

    const mimeCandidates = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm',
    ];
    const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';

    const recorder = chosenMime
      ? new MediaRecorder(combinedStream, { mimeType: chosenMime, videoBitsPerSecond: 5_000_000 })
      : new MediaRecorder(combinedStream);

    const chunks = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise((resolve, reject) => {
      recorder.onstop = () => {
        resolve({
          blob: new Blob(chunks, { type: chosenMime || 'video/webm' }),
          extension: ext,
        });
      };
      recorder.onerror = (e) => reject(e?.error || new Error('Video recording failed.'));
    });

    const drawBackground = (elapsedSec) => {
      ctx.fillStyle = themeGrad;
      ctx.fillRect(0, 0, width, height);

      if (cfg.bgMode === 'video' && bgVideoEl && bgVideoEl.readyState >= 2) {
        drawFittedMedia(ctx, bgVideoEl, 0, 0, width, height, {
          fit: cfg.fullPageVideoFit || 'smart',
          posX: cfg.fullPageVideoPosX ?? 50,
          posY: cfg.fullPageVideoPosY ?? 50,
          scale: cfg.fullPageVideoScale ?? 1,
          blurBackdropAlpha: 0.75,
          bgColor: '#08060e',
        });
        ctx.fillStyle = `rgba(8, 6, 14, ${cfg.fullPageVideoOverlay ?? 0.45})`;
        ctx.fillRect(0, 0, width, height);
        return;
      }

      if (cfg.bgMode === 'photo' && bgPhotoImages.length > 0) {
        const bgFilterCss = getFilterCss(cfg.fullPagePhotoFilter);
        const bgFit = cfg.fullPagePhotoFit || 'smart';
        if (cfg.bgPhotoStyle === 'collage' && bgPhotoImages.length > 1) {
          const cells = getCollageGridCells(bgPhotoImages.length, width, height);
          cells.forEach((cell, idx) => {
            drawFittedMedia(ctx, bgPhotoImages[idx], cell.x, cell.y, cell.w, cell.h, {
              fit: bgFit === 'cover' || bgFit === 'fill' ? bgFit : 'smart',
              filterCss: bgFilterCss,
              blurBackdropAlpha: 0.75,
              bgColor: '#08060e',
            });
          });
        } else if (cfg.bgPhotoStyle === 'slideshow' && bgPhotoImages.length > 1) {
          const slidePeriod = 4.5;
          const idx = Math.floor(elapsedSec / slidePeriod) % bgPhotoImages.length;
          const nextIdx = (idx + 1) % bgPhotoImages.length;
          const frac = (elapsedSec % slidePeriod) / slidePeriod;
          drawFittedMedia(ctx, bgPhotoImages[idx], 0, 0, width, height, {
            fit: bgFit === 'cover' || bgFit === 'fill' ? bgFit : 'smart',
            filterCss: bgFilterCss,
            blurBackdropAlpha: 0.75,
            bgColor: '#08060e',
          });
          if (frac > 0.78) {
            ctx.save();
            ctx.globalAlpha = easeInOutCubic((frac - 0.78) / 0.22);
            drawFittedMedia(ctx, bgPhotoImages[nextIdx], 0, 0, width, height, {
              fit: bgFit === 'cover' || bgFit === 'fill' ? bgFit : 'smart',
              filterCss: bgFilterCss,
              blurBackdropAlpha: 0.75,
              bgColor: '#08060e',
            });
            ctx.restore();
          }
        } else {
          drawFittedMedia(ctx, bgPhotoImages[0], 0, 0, width, height, {
            fit: bgFit,
            posX: cfg.fullPagePhotoPosX ?? 50,
            posY: cfg.fullPagePhotoPosY ?? 50,
            scale: cfg.fullPagePhotoScale ?? 1,
            filterCss: bgFilterCss,
            blurBackdropAlpha: 0.75,
            bgColor: '#08060e',
          });
        }
        ctx.fillStyle = `rgba(8, 6, 14, ${cfg.fullPagePhotoOverlay ?? 0.45})`;
        ctx.fillRect(0, 0, width, height);
        return;
      }

      drawPatternBackdrop(ctx, width, height, cfg);
    };

    const drawScene = (scene, localT, sceneFrac) => {
      const fadeIn = Math.min(1, localT / 0.45);
      const fadeOut = Math.min(1, (scene.duration - localT) / 0.42);
      const alpha = clamp(Math.min(fadeIn, fadeOut), 0, 1);
      const lift = (1 - easeInOutCubic(fadeIn)) * 22;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(0, lift);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const padX = isVertical ? 48 : 80;
      const contentW = width - padX * 2;
      const accent = cfg.accent || '#d4af37';

      if (scene.kind === 'title') {
        // Occasion pill
        ctx.font = `700 ${isVertical ? 16 : 18}px "${fontFamily}", system-ui, sans-serif`;
        const pillText = occasion;
        const pw = Math.min(contentW, ctx.measureText(pillText).width + 48);
        roundRectPath(ctx, width / 2 - pw / 2, height * 0.25 - 20, pw, 40, 20);
        ctx.fillStyle = palette.lightBg ? 'rgba(255,255,255,0.72)' : 'rgba(0,0,0,0.45)';
        ctx.fill();
        ctx.strokeStyle = `${accent}aa`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.fillText(pillText, width / 2, height * 0.25 + 1);

        // Relationship
        ctx.fillStyle = accent;
        ctx.font = `600 ${isVertical ? 16 : 18}px "${fontFamily}", system-ui, sans-serif`;
        ctx.fillText(relationship, width / 2, height * 0.37);

        // Recipient name with crisp shadow
        ctx.save();
        ctx.shadowColor = palette.lightBg ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 18;
        ctx.fillStyle = palette.primaryText;
        const nameSize = recipient.length > 18 ? (isVertical ? 48 : 58) : (isVertical ? 60 : 76);
        ctx.font = `700 ${nameSize}px "${fontFamily}", Georgia, serif`;
        const nameLines = wrapLines(ctx, recipient, contentW, 2);
        let ny = height * 0.48 - ((nameLines.length - 1) * nameSize * 0.56);
        nameLines.forEach((ln) => {
          ctx.fillText(ln, width / 2, ny);
          ny += nameSize * 1.12;
        });
        ctx.restore();

        // Stickers
        if (stickers.length > 0) {
          ctx.font = `600 15px "${fontFamily}", system-ui, sans-serif`;
          const stickerRow = stickers.slice(0, 3).map((s) => `✦ ${s}`).join('   •   ');
          ctx.fillStyle = palette.mutedText;
          ctx.fillText(stickerRow, width / 2, ny + 18, contentW);
        }

        // Sender hint
        ctx.fillStyle = palette.mutedText;
        ctx.font = `500 ${isVertical ? 20 : 22}px system-ui, sans-serif`;
        ctx.fillText(`From ${sender}`, width / 2, height * 0.72);
      } else if (scene.kind === 'message') {
        const cardX = padX;
        const cardW = contentW;
        const cardH = isVertical ? height * 0.64 : height * 0.72;
        const cardY = (height - cardH) / 2;
        drawStyledCard(ctx, cardX, cardY, cardW, cardH, cfg, palette, 30);

        ctx.fillStyle = accent;
        ctx.font = `700 17px system-ui, sans-serif`;
        ctx.fillText(`DEAR ${recipient.toUpperCase()}`, width / 2, cardY + 54);

        const maxTextW = cardW - (isVertical ? 64 : 110);
        const fSize = message.length > 420 ? 21 : message.length > 260 ? 25 : message.length > 140 ? 28 : 33;
        const lineH = Math.round(fSize * 1.52);
        const maxLines = Math.max(4, Math.floor((cardH - 130) / lineH));
        ctx.font = `400 ${fSize}px system-ui, sans-serif`;
        ctx.fillStyle = palette.primaryText;
        const lines = wrapLines(ctx, message, maxTextW, maxLines);
        const blockH = lines.length * lineH;
        let ty = cardY + 76 + (cardH - 110 - blockH) / 2 + lineH / 2;
        lines.forEach((ln) => {
          ctx.fillText(ln, width / 2, ty);
          ty += lineH;
        });
      } else if (scene.kind === 'photo-single') {
        const item = scene.items[0];
        const top = isVertical ? 96 : 56;
        const bot = isVertical ? 96 : 56;
        drawSinglePhotoFrame(ctx, item, padX, top, contentW, height - top - bot, {
          cfg,
          layoutMode,
          fontFamily,
        });
      } else if (scene.kind === 'photo-polaroid') {
        const list = scene.items;
        const areaY = isVertical ? 110 : 78;
        const areaH = height - areaY - (isVertical ? 110 : 74);
        const gap = 26;
        if (isVertical) {
          const cardH = list.length === 1 ? areaH : (areaH - gap) / 2;
          list.forEach((item, i) => {
            const { w: sw, h: sh } = getSourceDims(item.element);
            const ratio = sw && sh ? sw / sh : 4 / 3;
            const maxW = contentW * 0.92;
            let pw = Math.min(maxW, (cardH - 54) * ratio + 24);
            let ph = cardH;
            if (pw < maxW * 0.62) pw = maxW * 0.72;
            drawSinglePhotoFrame(ctx, item, (width - pw) / 2, areaY + i * (cardH + gap), pw, ph, {
              cfg,
              layoutMode: 'polaroid-scatter',
              fontFamily,
              tiltDeg: (scene.startIdx + i) % 2 === 0 ? -2.2 : 2.2,
            });
          });
        } else {
          const slotW = (contentW - gap * (list.length - 1)) / list.length;
          list.forEach((item, i) => {
            const ph = Math.min(areaH, list.length === 1 ? areaH : areaH * 0.92);
            const py = areaY + (areaH - ph) / 2 + (i % 2 === 1 && list.length > 1 ? 14 : -8);
            drawSinglePhotoFrame(ctx, item, padX + i * (slotW + gap), py, slotW, ph, {
              cfg,
              layoutMode: 'polaroid-scatter',
              fontFamily,
              tiltDeg: (scene.startIdx + i) % 2 === 0 ? -2.5 : 2.3,
            });
          });
        }
      } else if (scene.kind === 'photo-bento') {
        const areaY = isVertical ? 96 : 64;
        const areaH = height - areaY - (isVertical ? 96 : 64);
        const cells = getBentoCells(scene.items.length, padX, areaY, contentW, areaH, 16);
        cells.forEach((cell, i) => {
          drawSinglePhotoFrame(ctx, scene.items[i], cell.x, cell.y, cell.w, cell.h, {
            cfg,
            layoutMode: 'bento-collage',
            fontFamily,
          });
        });
      } else if (scene.kind === 'photo-arch') {
        const list = scene.items;
        const areaY = isVertical ? 110 : 76;
        const areaH = height - areaY - (isVertical ? 110 : 72);
        const gap = 28;
        if (isVertical && list.length > 1) {
          const ch = (areaH - gap) / list.length;
          const cw = Math.min(contentW * 0.8, ch * 0.82);
          list.forEach((item, i) => {
            drawSinglePhotoFrame(ctx, item, (width - cw) / 2, areaY + i * (ch + gap), cw, ch, {
              cfg,
              layoutMode: 'arch-gallery',
              fontFamily,
            });
          });
        } else {
          const maxSlotW = (contentW - gap * (list.length - 1)) / list.length;
          const cw = Math.min(maxSlotW, areaH * 0.78);
          const totalW = cw * list.length + gap * (list.length - 1);
          const startX = (width - totalW) / 2;
          list.forEach((item, i) => {
            drawSinglePhotoFrame(ctx, item, startX + i * (cw + gap), areaY, cw, areaH, {
              cfg,
              layoutMode: 'arch-gallery',
              fontFamily,
            });
          });
        }
      } else if (scene.kind === 'photo-filmstrip') {
        const stripH = isVertical ? 480 : 450;
        const stripY = (height - stripH) / 2;
        ctx.fillStyle = 'rgba(9,9,11,0.94)';
        ctx.fillRect(0, stripY, width, stripH);

        // Perforated film sprockets top & bottom
        ctx.fillStyle = '#52525b';
        const holeOffset = (sceneFrac * 180) % 44;
        for (let hx = -44; hx < width + 44; hx += 44) {
          roundRectPath(ctx, hx - holeOffset, stripY + 12, 22, 16, 4);
          ctx.fill();
          roundRectPath(ctx, hx - holeOffset, stripY + stripH - 28, 22, 16, 4);
          ctx.fill();
        }

        const frameH = stripH - 88;
        const frameY = stripY + 44;
        const gap = 28;
        const widths = scene.items.map((item) => {
          const { w: sw, h: sh } = getSourceDims(item.element);
          const ratio = sw && sh ? clamp(sw / sh, 0.56, 1.9) : 4 / 3;
          return Math.round(frameH * ratio);
        });
        const totalStripW = widths.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, widths.length - 1);
        let fx = totalStripW <= width - 80
          ? (width - totalStripW) / 2
          : 60 - easeInOutCubic(sceneFrac) * Math.max(0, totalStripW - (width - 120));
        scene.items.forEach((item, i) => {
          drawSinglePhotoFrame(ctx, item, fx, frameY, widths[i], frameH, {
            cfg,
            layoutMode: 'filmstrip-reel',
            fontFamily,
          });
          fx += widths[i] + gap;
        });
      } else if (scene.kind === 'photo-timeline') {
        const item = scene.items[0];
        const isEven = (scene.idx || 0) % 2 === 0;
        const areaY = isVertical ? 110 : 90;
        const areaH = height - areaY - (isVertical ? 110 : 90);
        if (isVertical) {
          const photoH = areaH * 0.68;
          drawSinglePhotoFrame(ctx, item, padX, areaY, contentW, photoH, {
            cfg,
            layoutMode: 'timeline-zig',
            fontFamily,
          });
          drawStyledCard(ctx, padX, areaY + photoH + 24, contentW, areaH - photoH - 24, cfg, palette, 22);
          ctx.fillStyle = accent;
          ctx.font = `700 16px system-ui, sans-serif`;
          ctx.fillText(`MEMORY #${String((scene.idx || 0) + 1).padStart(2, '0')}`, width / 2, areaY + photoH + 66);
          ctx.fillStyle = palette.primaryText;
          ctx.font = `600 24px "${fontFamily}", Georgia, serif`;
          const lines = wrapLines(ctx, item.caption || 'Captured moment worth keeping forever', contentW - 48, 3);
          let ly = areaY + photoH + 114;
          lines.forEach((ln) => {
            ctx.fillText(ln, width / 2, ly);
            ly += 34;
          });
        } else {
          // Vertical glowing timeline spine in center
          const sg = ctx.createLinearGradient(0, areaY - 20, 0, areaY + areaH + 20);
          sg.addColorStop(0, 'rgba(251,191,36,0)');
          sg.addColorStop(0.5, accent);
          sg.addColorStop(1, 'rgba(251,191,36,0)');
          ctx.strokeStyle = sg;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(width / 2, areaY - 10);
          ctx.lineTo(width / 2, areaY + areaH + 10);
          ctx.stroke();

          const colW = contentW / 2 - 28;
          const photoX = isEven ? padX : width / 2 + 28;
          const textX = isEven ? width / 2 + 28 : padX;
          drawSinglePhotoFrame(ctx, item, photoX, areaY, colW, areaH, {
            cfg,
            layoutMode: 'timeline-zig',
            fontFamily,
          });
          const cardH = Math.min(260, areaH * 0.58);
          const cardY = areaY + (areaH - cardH) / 2;
          drawStyledCard(ctx, textX, cardY, colW, cardH, cfg, palette, 24);
          ctx.fillStyle = accent;
          ctx.font = `700 16px system-ui, sans-serif`;
          ctx.fillText(`MEMORY #${String((scene.idx || 0) + 1).padStart(2, '0')}`, textX + colW / 2, cardY + 54);
          ctx.fillStyle = palette.primaryText;
          ctx.font = `600 24px "${fontFamily}", Georgia, serif`;
          const lines = wrapLines(ctx, item.caption || 'Captured moment worth keeping forever', colW - 54, 4);
          let ly = cardY + 108;
          lines.forEach((ln) => {
            ctx.fillText(ln, textX + colW / 2, ly);
            ly += 36;
          });
        }
      } else if (scene.kind === 'chapters') {
        ctx.fillStyle = accent;
        ctx.font = `700 20px system-ui, sans-serif`;
        ctx.fillText('MEMORY CHAPTERS', width / 2, isVertical ? 110 : 90);

        const list = scene.items;
        const startY = isVertical ? 160 : 140;
        const availH = height - startY - 80;
        const gap = 20;
        const boxH = (availH - gap * (list.length - 1)) / list.length;
        list.forEach((ch, idx) => {
          const by = startY + idx * (boxH + gap);
          drawStyledCard(ctx, padX, by, contentW, boxH, cfg, palette, 22);
          ctx.textAlign = 'left';
          ctx.fillStyle = accent;
          ctx.font = `700 14px system-ui, sans-serif`;
          ctx.fillText((ch.date || `CHAPTER ${idx + 1}`).toUpperCase(), padX + 28, by + 36);
          ctx.fillStyle = palette.primaryText;
          ctx.font = `700 24px "${fontFamily}", Georgia, serif`;
          ctx.fillText((ch.title || `Chapter ${idx + 1}`).slice(0, 44), padX + 28, by + 72, contentW - 56);
          ctx.fillStyle = palette.mutedText;
          ctx.font = `400 18px system-ui, sans-serif`;
          const noteLines = wrapLines(ctx, ch.note || '', contentW - 56, 2);
          noteLines.forEach((ln, li) => {
            ctx.fillText(ln, padX + 28, by + 108 + li * 26);
          });
          ctx.textAlign = 'center';
        });
      } else if (scene.kind === 'secret') {
        const cardH = Math.min(420, height * 0.56);
        const cardY = (height - cardH) / 2;
        drawStyledCard(ctx, padX, cardY, contentW, cardH, cfg, palette, 28);
        ctx.fillStyle = accent;
        ctx.font = `700 18px system-ui, sans-serif`;
        ctx.fillText('SECRET P.S. NOTE', width / 2, cardY + 62);
        ctx.fillStyle = palette.primaryText;
        ctx.font = `600 ${isVertical ? 28 : 32}px "${fontFamily}", Georgia, serif`;
        const lines = wrapLines(ctx, secret, contentW - 88, 7);
        const lh = isVertical ? 40 : 46;
        let sy = cardY + cardH / 2 - ((lines.length - 1) * lh) / 2 + 18;
        lines.forEach((ln) => {
          ctx.fillText(ln, width / 2, sy);
          sy += lh;
        });
      } else if (scene.kind === 'closing') {
        ctx.fillStyle = palette.mutedText;
        ctx.font = `600 ${isVertical ? 20 : 22}px system-ui, sans-serif`;
        ctx.fillText('WITH WARMTH FROM', width / 2, height * 0.44);
        ctx.save();
        ctx.shadowColor = palette.lightBg ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 18;
        ctx.fillStyle = accent;
        ctx.font = `700 ${isVertical ? 54 : 68}px "${fontFamily}", Georgia, serif`;
        ctx.fillText(sender, width / 2, height * 0.54, contentW);
        ctx.restore();
      }

      ctx.restore();
    };

    if (onProgress) onProgress(8, 'Recording live 3D greeting video...');
    recorder.start(250);

    const startMs = performance.now();
    let prevMs = startMs;

    return await new Promise((resolve, reject) => {
      const drawFrame = (now) => {
        try {
          const elapsedMs = now - startMs;
          const rawDt = Math.min(0.05, Math.max(0.001, (now - prevMs) / 1000));
          prevMs = now;
          const elapsedSec = elapsedMs / 1000;
          const overallProgress = clamp(elapsedMs / totalMs, 0, 1);

          if (onProgress) {
            onProgress(Math.min(99, Math.round(8 + overallProgress * 91)), `Rendering greeting video... ${Math.round(overallProgress * 100)}%`);
          }

          drawBackground(elapsedSec);
          atmosphere.renderFrame(ctx, rawDt, { clear: false });

          const activeScene =
            scenes.find((s) => elapsedSec >= s.start && elapsedSec < s.end) ||
            scenes[scenes.length - 1];
          const localT = clamp(elapsedSec - activeScene.start, 0, activeScene.duration);
          const sceneFrac = clamp(localT / activeScene.duration, 0, 1);
          drawScene(activeScene, localT, sceneFrac);

          if (elapsedMs < totalMs) {
            requestAnimationFrame(drawFrame);
          } else {
            if (onProgress) onProgress(100, 'Finalizing video file...');
            recorder.stop();
            donePromise
              .then((res) => {
                cleanupAll();
                resolve(res);
              })
              .catch((err) => {
                cleanupAll();
                reject(err);
              });
          }
        } catch (err) {
          cleanupAll();
          try {
            recorder.stop();
          } catch {
            // ignore
          }
          reject(err);
        }
      };
      requestAnimationFrame(drawFrame);
    });
  } catch (err) {
    cleanupAll();
    throw err;
  }
}
