import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const SPEED_MULT = { calm: 0.55, balanced: 1, dynamic: 1.55 };
const INTENSITY_MULT = { subtle: 0.65, normal: 1, intense: 1.4 };
const GLOW_ALPHA = { soft: 0.68, studio: 0.9, vivid: 1.08 };

const HOLI_COLORS = ['#ec4899', '#facc15', '#06b6d4', '#a855f7', '#22c55e', '#fb7185', '#f97316'];
const FIREWORK_PALETTES = [
  ['#fde047', '#f59e0b', '#ffffff'],
  ['#fb7185', '#f43f5e', '#fde68a'],
  ['#38bdf8', '#818cf8', '#e0f2fe'],
  ['#34d399', '#fde047', '#a7f3d0'],
  ['#e879f9', '#f472b6', '#ffffff'],
];
const TREE_BULB_COLORS = ['#ef4444', '#fde047', '#22c55e', '#38bdf8', '#e879f9', '#fb923c'];

function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || '#e5b84b').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawSixPointSnowflake(ctx, radius, alpha) {
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = Math.max(0.8, radius * 0.13);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(-radius * 0.28, -radius * 0.78);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(radius * 0.28, -radius * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFourPointStar(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = hexToRgba(color, alpha);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHeartPath(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.35);
  ctx.bezierCurveTo(-r * 0.9, -r * 0.35, -r * 0.85, -r * 1.15, 0, -r * 0.45);
  ctx.bezierCurveTo(r * 0.85, -r * 1.15, r * 0.9, -r * 0.35, 0, r * 0.35);
  ctx.closePath();
}

function drawChristmasTree(ctx, cx, baseY, height, t, glowMult) {
  const layers = 5;
  const maxW = height * 0.62;

  // Soft ground ambient halo
  const halo = ctx.createRadialGradient(cx, baseY - height * 0.48, 8, cx, baseY - height * 0.48, height * 0.72);
  halo.addColorStop(0, `rgba(254, 240, 138, ${0.14 * glowMult})`);
  halo.addColorStop(0.55, `rgba(16, 185, 129, ${0.07 * glowMult})`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, baseY - height * 0.48, height * 0.72, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#4a2b14';
  const tw = height * 0.085;
  const th = height * 0.14;
  ctx.fillRect(cx - tw / 2, baseY - th, tw, th);

  // Layered snowy evergreen boughs
  for (let i = 0; i < layers; i++) {
    const p = i / (layers - 1);
    const tierY = baseY - th - p * height * 0.62;
    const tierH = height * (0.28 - p * 0.032);
    const w = maxW * (1 - p * 0.68);
    const grad = ctx.createLinearGradient(cx - w / 2, tierY, cx + w / 2, tierY - tierH);
    grad.addColorStop(0, '#043929');
    grad.addColorStop(0.5, i % 2 === 0 ? '#065f46' : '#047857');
    grad.addColorStop(1, '#022c22');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, tierY - tierH);
    ctx.quadraticCurveTo(cx + w * 0.34, tierY - tierH * 0.25, cx + w / 2, tierY + tierH * 0.08);
    ctx.quadraticCurveTo(cx + w * 0.2, tierY + tierH * 0.2, cx, tierY + tierH * 0.06);
    ctx.quadraticCurveTo(cx - w * 0.2, tierY + tierH * 0.2, cx - w / 2, tierY + tierH * 0.08);
    ctx.quadraticCurveTo(cx - w * 0.34, tierY - tierH * 0.25, cx, tierY - tierH);
    ctx.closePath();
    ctx.fill();

    // Snow cap accents on branch tips
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.42)';
    ctx.lineWidth = Math.max(1.2, height * 0.012);
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.46, tierY + tierH * 0.03);
    ctx.quadraticCurveTo(cx - w * 0.16, tierY + tierH * 0.15, cx + w * 0.08, tierY + tierH * 0.04);
    ctx.stroke();
  }

  // Draped garland ribbons
  ctx.strokeStyle = `rgba(253, 224, 71, ${0.42 * glowMult})`;
  ctx.lineWidth = Math.max(1, height * 0.008);
  for (let g = 0; g < 3; g++) {
    const gy = baseY - th - height * (0.2 + g * 0.2);
    const gw = maxW * (0.39 - g * 0.1);
    ctx.beginPath();
    ctx.moveTo(cx - gw, gy - 4);
    ctx.quadraticCurveTo(cx, gy + height * 0.065, cx + gw, gy - 12);
    ctx.stroke();
  }

  // Twinkling multicolored fairy bulbs with real bloom & star glint
  const totalBulbs = 28;
  for (let i = 0; i < totalBulbs; i++) {
    const p = i / (totalBulbs - 1);
    const y = baseY - th - height * 0.06 - p * height * 0.72;
    const span = maxW * (1 - p * 0.84) * 0.44;
    const waveX = Math.sin(i * 2.15) * span;
    const color = TREE_BULB_COLORS[i % TREE_BULB_COLORS.length];
    const blink = Math.sin(t * 3.8 + i * 0.92);
    const on = blink > -0.25 ? Math.min(1, (blink + 0.25) / 0.65) : 0.08;
    const r = Math.max(2.5, height * 0.014) * (0.75 + on * 0.45);

    if (on > 0.25) {
      const bulbHalo = ctx.createRadialGradient(cx + waveX, y, 0, cx + waveX, y, r * 4.5);
      bulbHalo.addColorStop(0, hexToRgba(color, 0.75 * on * glowMult));
      bulbHalo.addColorStop(0.45, hexToRgba(color, 0.22 * on * glowMult));
      bulbHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bulbHalo;
      ctx.beginPath();
      ctx.arc(cx + waveX, y, r * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = on > 0.35 ? '#fffdf5' : hexToRgba(color, 0.35);
    ctx.beginPath();
    ctx.arc(cx + waveX, y, r * 0.68, 0, Math.PI * 2);
    ctx.fill();

    if (on > 0.82) {
      drawFourPointStar(ctx, cx + waveX, y, r * 3.1, color, 0.75 * on);
    }
  }

  // Topper Bethlehem Star
  const starY = baseY - th - height * 0.86;
  const starPulse = 0.85 + Math.sin(t * 3.2) * 0.18;
  const starGlow = ctx.createRadialGradient(cx, starY, 1, cx, starY, height * 0.15 * starPulse);
  starGlow.addColorStop(0, `rgba(255, 252, 220, ${0.95 * glowMult})`);
  starGlow.addColorStop(0.3, `rgba(250, 204, 21, ${0.55 * glowMult})`);
  starGlow.addColorStop(1, 'rgba(250,204,21,0)');
  ctx.fillStyle = starGlow;
  ctx.beginPath();
  ctx.arc(cx, starY, height * 0.15 * starPulse, 0, Math.PI * 2);
  ctx.fill();
  drawFourPointStar(ctx, cx, starY, height * 0.085 * starPulse, '#fef08a', 1);
  ctx.save();
  ctx.translate(cx, starY);
  ctx.rotate(Math.PI / 4);
  drawFourPointStar(ctx, 0, 0, height * 0.055 * starPulse, '#fde047', 0.9);
  ctx.restore();
}

function drawSantaCaravan(ctx, w, h, t, glowMult) {
  // Glowing winter moon
  const moonX = w * 0.2;
  const moonY = h * 0.22;
  const moonR = Math.min(w, h) * 0.09;
  const moonAura = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.2);
  moonAura.addColorStop(0, `rgba(254, 249, 195, ${0.42 * glowMult})`);
  moonAura.addColorStop(0.5, `rgba(253, 230, 138, ${0.14 * glowMult})`);
  moonAura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = moonAura;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 3.2, 0, Math.PI * 2);
  ctx.fill();

  const moonGrad = ctx.createRadialGradient(moonX - moonR * 0.25, moonY - moonR * 0.25, 2, moonX, moonY, moonR);
  moonGrad.addColorStop(0, '#fffef0');
  moonGrad.addColorStop(0.8, '#fde68a');
  moonGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();

  // Flight loop left to right across the moonlit sky
  const cycle = (t * 0.075) % 1;
  const px = -190 + cycle * (w + 420);
  const py = h * 0.24 + Math.sin(cycle * Math.PI * 2) * h * 0.055;
  const scale = Math.max(0.58, Math.min(1.08, w / 960));

  // Sparkling gold stardust ribbon trailing behind sleigh
  for (let i = 0; i < 28; i++) {
    const backX = px - i * 11 * scale - 24 * scale;
    const backY = py + Math.sin((t * 3 + i * 0.45)) * 11 * scale + (i % 3 - 1) * 5 * scale;
    const a = (1 - i / 28) * 0.72 * glowMult;
    const sr = (1 - i / 36) * 4.5 * scale;
    drawFourPointStar(ctx, backX, backY, sr, i % 3 === 0 ? '#ffffff' : '#fde047', a);
  }

  ctx.save();
  ctx.translate(px, py);
  ctx.scale(scale, scale);
  ctx.rotate(Math.cos(cycle * Math.PI * 2) * 0.06);

  // Golden reins linking sleigh to reindeer team
  ctx.strokeStyle = `rgba(253, 224, 71, ${0.75 * glowMult})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.quadraticCurveTo(95, -6, 175, -10);
  ctx.stroke();

  // Sleigh silhouette + gold runner
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-48, 22);
  ctx.lineTo(18, 22);
  ctx.quadraticCurveTo(34, 22, 36, 10);
  ctx.stroke();

  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-44, 15);
  ctx.lineTo(16, 15);
  ctx.quadraticCurveTo(28, 12, 24, -4);
  ctx.lineTo(8, -2);
  ctx.lineTo(-10, 6);
  ctx.quadraticCurveTo(-24, 0, -40, -14);
  ctx.quadraticCurveTo(-52, -8, -44, 15);
  ctx.closePath();
  ctx.fill();

  // Gold sleigh trim
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Santa figure & hat
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-8, -8, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.arc(-4, -18, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(-1, -15, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-10, -21);
  ctx.lineTo(2, -21);
  ctx.lineTo(-13, -33);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-13, -33, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // 3 galloping reindeer silhouettes (Rudolph leading!)
  const deerXs = [78, 128, 178];
  deerXs.forEach((dx, idx) => {
    const bob = Math.sin(t * 7.2 + idx * 1.15) * 5;
    const isRudolph = idx === 2;
    ctx.save();
    ctx.translate(dx, -2 + bob);
    ctx.fillStyle = '#451a03';
    // Body
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Neck & head
    ctx.beginPath();
    ctx.moveTo(10, -3);
    ctx.lineTo(18, -19);
    ctx.lineTo(27, -17);
    ctx.lineTo(21, -8);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
    // Antlers
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(19, -19);
    ctx.lineTo(14, -30);
    ctx.moveTo(17, -25);
    ctx.lineTo(21, -29);
    ctx.moveTo(21, -18);
    ctx.lineTo(24, -29);
    ctx.stroke();
    // Legs
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.8;
    const swing = Math.sin(t * 7.2 + idx * 1.15) * 8;
    ctx.beginPath();
    ctx.moveTo(10, 5);
    ctx.lineTo(15 + swing, 18);
    ctx.moveTo(-10, 5);
    ctx.lineTo(-15 - swing, 18);
    ctx.stroke();
    // Rudolph's glowing red nose
    if (isRudolph) {
      const nosePulse = 0.7 + Math.sin(t * 8) * 0.3;
      const ng = ctx.createRadialGradient(28, -16, 0, 28, -16, 13 * nosePulse);
      ng.addColorStop(0, '#ff4d4f');
      ng.addColorStop(0.4, 'rgba(239,68,68,0.55)');
      ng.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(28, -16, 13 * nosePulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef2f2';
      ctx.beginPath();
      ctx.arc(28, -16, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  ctx.restore();
}

export default function RealAtmosphereCanvas({
  accentColor = '#e5b84b',
  secondaryColor = '#f43f5e',
  scene3d = 'aurora',
  atmosphereSpeed = 'balanced',
  atmosphereGlow = 'studio',
  motionIntensity = 'normal',
  lightBg = false,
  className = '',
}) {
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const speed = SPEED_MULT[atmosphereSpeed] || 1;
    const intensity = INTENSITY_MULT[motionIntensity] || 1;
    const glowMult = GLOW_ALPHA[atmosphereGlow] || 0.9;

    let width = 1;
    let height = 1;
    let dpr = 1;
    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';

    const resize = () => {
      const parent = canvas.parentElement;
      width = Math.max(1, parent?.clientWidth || window.innerWidth);
      height = Math.max(1, parent?.clientHeight || window.innerHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize, { passive: true });

    const rand = (min, max) => min + Math.random() * (max - min);
    const isSnowScene =
      scene3d === 'snowfall' ||
      scene3d === 'christmas-tree' ||
      scene3d === 'santa-sleigh' ||
      scene3d === 'white-blizzard' ||
      scene3d === 'grand-christmas-forest';

    // Particle pools tailored per atmosphere
    const snowCount = scene3d === 'white-blizzard' ? 210 : scene3d === 'grand-christmas-forest' ? 140 : 95;
    const snowFlakes = isSnowScene
      ? Array.from({ length: Math.round(snowCount * intensity) }, (_, i) => {
          const depth =
            scene3d === 'white-blizzard'
              ? i % 4 === 0
                ? 2
                : i % 4 === 1
                ? 1
                : 0
              : i % 3 === 0
              ? 2
              : i % 3 === 1
              ? 1
              : 0;
          return {
            x: rand(0, width),
            y: rand(0, height),
            depth,
            r:
              depth === 2
                ? rand(scene3d === 'white-blizzard' ? 9 : 6.5, scene3d === 'white-blizzard' ? 20 : 13)
                : depth === 1
                ? rand(3.5, 8)
                : rand(1.4, 3.2),
            vy:
              depth === 2
                ? rand(68, scene3d === 'white-blizzard' ? 128 : 92)
                : depth === 1
                ? rand(38, scene3d === 'white-blizzard' ? 78 : 56)
                : rand(18, 36),
            drift: scene3d === 'white-blizzard' ? rand(24, 62) : rand(-18, 18),
            phase: rand(0, Math.PI * 2),
            spin: rand(-1.3, 1.3),
            angle: rand(0, Math.PI * 2),
            alpha:
              scene3d === 'white-blizzard'
                ? depth === 2
                  ? rand(0.45, 0.72)
                  : rand(0.75, 0.98)
                : depth === 2
                ? rand(0.22, 0.42)
                : depth === 1
                ? rand(0.65, 0.92)
                : rand(0.35, 0.65),
          };
        })
      : [];

    // Living flame embers & smoke
    const flameEmbers = scene3d === 'living-flame'
      ? Array.from({ length: Math.round(78 * intensity) }, () => ({
          x: rand(width * 0.04, width * 0.96),
          y: rand(height * 0.45, height * 1.05),
          vy: rand(65, 165),
          vx: rand(-22, 22),
          r: rand(1.4, 4.2),
          life: rand(0.2, 1),
          decay: rand(0.25, 0.55),
          hue: Math.random() > 0.4 ? '#fde047' : Math.random() > 0.5 ? '#fb923c' : '#ef4444',
        }))
      : [];

    // Water flow droplets / spray
    const waterDroplets = scene3d === 'water-flow'
      ? Array.from({ length: Math.round(46 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(height * 0.45, height),
          vx: rand(26, 84),
          vy: rand(-18, -4),
          r: rand(1.6, 4.8),
          alpha: rand(0.25, 0.72),
          phase: rand(0, Math.PI * 2),
        }))
      : [];

    // Lightning storm rain + bolts
    const stormDrops = scene3d === 'lightning-storm'
      ? Array.from({ length: Math.round(160 * intensity) }, () => ({
          x: rand(-width * 0.2, width * 1.25),
          y: rand(-height * 0.2, height),
          len: rand(22, 54),
          speed: rand(560, 920),
          alpha: rand(0.22, 0.62),
        }))
      : [];
    let lightningFlash = 0;
    let lightningBolt = null;
    let nextLightningTimer = rand(1.6, 3.4);

    // Fireflies
    const fireflies = scene3d === 'firefly-meadow'
      ? Array.from({ length: Math.round(44 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(height * 0.1, height * 0.92),
          vx: rand(-16, 16),
          vy: rand(-10, 10),
          phase: rand(0, Math.PI * 2),
          speed: rand(1.2, 2.8),
          r: rand(2.2, 4.8),
        }))
      : [];

    // Underwater bubbles
    const oceanBubbles = scene3d === 'underwater-bubbles'
      ? Array.from({ length: Math.round(48 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(0, height * 1.15),
          r: rand(4, 22),
          vy: rand(28, 72),
          phase: rand(0, Math.PI * 2),
          sway: rand(8, 22),
        }))
      : [];

    // Golden sunbeam dust motes
    const sunMotes = scene3d === 'golden-sunbeams'
      ? Array.from({ length: Math.round(58 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(0, height),
          vx: rand(6, 18),
          vy: rand(-6, 10),
          r: rand(1.2, 3.6),
          phase: rand(0, Math.PI * 2),
        }))
      : [];

    // Sakura wind petals
    const sakuraPetals = scene3d === 'cherry-blossom-wind'
      ? Array.from({ length: Math.round(62 * intensity) }, () => ({
          x: rand(-width * 0.1, width),
          y: rand(-height * 0.1, height),
          vx: rand(75, 160),
          vy: rand(22, 62),
          size: rand(6, 13),
          angle: rand(0, Math.PI * 2),
          spin: rand(-3.5, 3.5),
          flip: rand(0, Math.PI * 2),
          color: Math.random() > 0.35 ? '#fbcfe8' : Math.random() > 0.5 ? '#f9a8d4' : '#ffffff',
        }))
      : [];

    // Lava lamp molten blobs
    const lavaBlobs = scene3d === 'lava-lamp-aura'
      ? Array.from({ length: 7 }, (_, i) => ({
          x: rand(width * 0.12, width * 0.88),
          y: rand(height * 0.18, height * 0.86),
          r: rand(Math.min(width, height) * 0.14, Math.min(width, height) * 0.25),
          vx: rand(-18, 18),
          vy: rand(-22, 22),
          phase: i * 1.1,
          color: i % 2 === 0 ? accentColor : secondaryColor || '#ec4899',
        }))
      : [];

    // Golden spark waterfall streaks
    const waterfallSparks = scene3d === 'golden-spark-waterfall'
      ? Array.from({ length: Math.round(92 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(-height * 0.2, height),
          vy: rand(140, 290),
          len: rand(28, 72),
          alpha: rand(0.32, 0.88),
          color: Math.random() > 0.35 ? '#fde047' : Math.random() > 0.5 ? '#f59e0b' : '#ffffff',
        }))
      : [];

    // Autumn leaves
    const AUTUMN_COLORS = ['#ea580c', '#dc2626', '#d97706', '#f59e0b', '#b45309'];
    const autumnLeaves = scene3d === 'autumn-leaves'
      ? Array.from({ length: Math.round(44 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(-height * 0.15, height),
          vy: rand(34, 72),
          vx: rand(-18, 42),
          size: rand(9, 18),
          angle: rand(0, Math.PI * 2),
          spin: rand(-2.4, 2.4),
          flip: rand(0, Math.PI * 2),
          color: AUTUMN_COLORS[Math.floor(Math.random() * AUTUMN_COLORS.length)],
        }))
      : [];

    const rockets = [];
    const sparks = [];
    let nextFireworkTimer = 0.25;
    const spawnRocket = () => {
      const palette = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      rockets.push({
        x: rand(width * 0.14, width * 0.86),
        y: height + 12,
        vx: rand(-28, 28),
        vy: -rand(height * 0.62, height * 0.88),
        targetY: rand(height * 0.14, height * 0.42),
        palette,
        trail: [],
      });
    };
    const explodeRocket = (rx, ry, palette) => {
      const shellType = Math.random();
      const count = Math.round((shellType < 0.35 ? 62 : 48) * Math.min(1.25, intensity));
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
        const speedMag = shellType < 0.35 ? rand(55, 175) : rand(95, 165);
        sparks.push({
          x: rx,
          y: ry,
          vx: Math.cos(angle) * speedMag,
          vy: Math.sin(angle) * speedMag,
          life: 1,
          decay: rand(0.45, 0.88),
          color: palette[i % palette.length],
          size: rand(1.8, 3.6),
          trail: [],
          flash: i === 0 ? 1 : 0,
        });
      }
      // Inner glittering core ring
      for (let i = 0; i < 16; i++) {
        const angle = rand(0, Math.PI * 2);
        const speedMag = rand(25, 65);
        sparks.push({
          x: rx,
          y: ry,
          vx: Math.cos(angle) * speedMag,
          vy: Math.sin(angle) * speedMag,
          life: 0.9,
          decay: rand(0.6, 1.0),
          color: '#ffffff',
          size: rand(1.2, 2.2),
          trail: [],
          flash: 0,
        });
      }
    };

    const holiClouds = [];
    const holiSpecks = [];
    let nextHoliTimer = 0.1;
    const spawnHoliBurst = (initial = false) => {
      const color = HOLI_COLORS[Math.floor(Math.random() * HOLI_COLORS.length)];
      const cx = initial ? rand(width * 0.1, width * 0.9) : Math.random() > 0.5 ? rand(0, width * 0.35) : rand(width * 0.65, width);
      const cy = rand(height * 0.12, height * 0.88);
      for (let p = 0; p < 3; p++) {
        holiClouds.push({
          x: cx + rand(-40, 40),
          y: cy + rand(-30, 30),
          r: initial ? rand(50, 120) : rand(22, 48),
          maxR: rand(120, Math.max(160, Math.min(width, height) * 0.32)),
          vx: rand(-22, 22),
          vy: rand(-18, 12),
          life: initial ? rand(0.4, 0.9) : 1,
          decay: rand(0.14, 0.24),
          color,
        });
      }
      for (let s = 0; s < 22; s++) {
        const ang = rand(0, Math.PI * 2);
        const spd = rand(40, 175);
        holiSpecks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          r: rand(2.2, 6.2),
          life: 1,
          decay: rand(0.32, 0.58),
          color: HOLI_COLORS[(Math.floor(Math.random() * HOLI_COLORS.length))],
        });
      }
    };
    if (scene3d === 'holi-gulal') {
      for (let i = 0; i < 4; i++) spawnHoliBurst(true);
    }

    const petals = scene3d === 'petals'
      ? Array.from({ length: Math.round(42 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(-height * 0.2, height),
          vy: rand(30, 68),
          vx: rand(-16, 26),
          size: rand(7, 16),
          angle: rand(0, Math.PI * 2),
          spin: rand(-2.2, 2.2),
          flip: rand(0, Math.PI * 2),
          flipSpeed: rand(1.4, 3.2),
          color: Math.random() > 0.42 ? accentColor : secondaryColor || '#fb7185',
          alpha: rand(0.52, 0.88),
        }))
      : [];

    const rainDrops = scene3d === 'rain'
      ? Array.from({ length: Math.round(115 * intensity) }, () => ({
          x: rand(-width * 0.15, width * 1.15),
          y: rand(-height * 0.2, height),
          len: rand(16, 44),
          speed: rand(420, 760),
          alpha: rand(0.18, 0.58),
          thick: rand(0.9, 1.8),
        }))
      : [];
    const ripples = [];

    const lanterns = scene3d === 'lanterns' || scene3d === 'floating-lotus'
      ? Array.from({ length: Math.round(18 * intensity) }, () => ({
          x: rand(width * 0.05, width * 0.95),
          y: rand(0, height * 1.15),
          size: rand(15, 34),
          vy: rand(18, 42),
          phase: rand(0, Math.PI * 2),
          sway: rand(10, 26),
        }))
      : [];

    const hearts = scene3d === 'hearts'
      ? Array.from({ length: Math.round(28 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(0, height * 1.15),
          size: rand(10, 26),
          vy: rand(22, 52),
          phase: rand(0, Math.PI * 2),
          color: Math.random() > 0.35 ? '#fb7185' : accentColor,
          alpha: rand(0.32, 0.78),
        }))
      : [];

    const confettiPieces = scene3d === 'confetti'
      ? Array.from({ length: Math.round(68 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(-height * 0.15, height),
          w: rand(6, 13),
          h: rand(4, 8),
          vy: rand(52, 118),
          vx: rand(-24, 24),
          angle: rand(0, Math.PI * 2),
          spin: rand(-4, 4),
          flip: rand(0, Math.PI * 2),
          color: HOLI_COLORS[Math.floor(Math.random() * HOLI_COLORS.length)],
        }))
      : [];

    const stars = Array.from({ length: Math.round(90 * intensity) }, () => ({
      x: rand(0, width),
      y: rand(0, height),
      r: rand(0.6, 2.2),
      phase: rand(0, Math.PI * 2),
      speed: rand(1.1, 3.2),
      color: Math.random() > 0.65 ? accentColor : '#ffffff',
    }));

    const meteors = [];
    let nextMeteorTimer = 0.6;

    const bokehOrbs = scene3d === 'bokeh-orbs'
      ? Array.from({ length: Math.round(22 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(0, height),
          r: rand(28, 92),
          vx: rand(-12, 12),
          vy: rand(-10, 10),
          phase: rand(0, Math.PI * 2),
          color: Math.random() > 0.45 ? accentColor : secondaryColor || '#a78bfa',
          alpha: rand(0.11, 0.28),
        }))
      : [];

    const crystals = scene3d === 'crystal-prisms'
      ? Array.from({ length: Math.round(16 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(0, height),
          r: rand(14, 34),
          vy: rand(-10, 10),
          vx: rand(-8, 8),
          angle: rand(0, Math.PI * 2),
          spin: rand(-0.6, 0.6),
          color: Math.random() > 0.5 ? accentColor : secondaryColor || '#38bdf8',
        }))
      : [];

    const nodes = scene3d === 'constellation'
      ? Array.from({ length: Math.round(34 * intensity) }, () => ({
          x: rand(0, width),
          y: rand(0, height),
          vx: rand(-14, 14),
          vy: rand(-12, 12),
          r: rand(1.8, 3.6),
        }))
      : [];

    const frame = (ts) => {
      if (isHidden) {
        rafId = 0;
        return;
      }
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const dt = rawDt * speed;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      // Ambient twinkling star dust for night-sky scenes
      if (
        scene3d === 'aurora' ||
        scene3d === 'galaxy' ||
        scene3d === 'fireworks' ||
        scene3d === 'meteor-shower' ||
        scene3d === 'santa-sleigh' ||
        scene3d === 'christmas-tree' ||
        scene3d === 'grand-christmas-forest' ||
        scene3d === 'rings'
      ) {
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.28 + Math.max(0, Math.sin(elapsed * s.speed + s.phase)) * 0.72;
          ctx.fillStyle = hexToRgba(s.color, tw * (lightBg ? 0.3 : 0.78));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 1. REALISTIC NORTHERN LIGHTS (AURORA)
      if (scene3d === 'aurora') {
        ctx.save();
        ctx.globalCompositeOperation = lightBg ? 'multiply' : 'screen';
        for (let band = 0; band < 3; band++) {
          const yBase = height * (0.24 + band * 0.2);
          const color = band === 0 ? accentColor : band === 1 ? secondaryColor || '#2dd4bf' : '#818cf8';
          const grad = ctx.createLinearGradient(0, yBase - 130, 0, yBase + 130);
          grad.addColorStop(0, hexToRgba(color, 0));
          grad.addColorStop(0.5, hexToRgba(color, (lightBg ? 0.12 : 0.28) * glowMult));
          grad.addColorStop(1, hexToRgba(color, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, height);
          for (let x = 0; x <= width; x += 28) {
            const wave =
              Math.sin(x * 0.0045 + elapsed * (0.7 + band * 0.22) + band) * 52 +
              Math.cos(x * 0.009 - elapsed * 0.45) * 24;
            ctx.lineTo(x, yBase + wave);
          }
          ctx.lineTo(width, height);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. REALISTIC GALAXY SPIRAL
      if (scene3d === 'galaxy') {
        ctx.save();
        ctx.translate(width / 2, height / 2);
        const maxR = Math.max(width, height) * 0.56;
        const core = ctx.createRadialGradient(0, 0, 8, 0, 0, maxR * 0.55);
        core.addColorStop(0, hexToRgba(accentColor, 0.25 * glowMult));
        core.addColorStop(0.5, hexToRgba(secondaryColor || '#6366f1', 0.14 * glowMult));
        core.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, maxR * 0.55, 0, Math.PI * 2);
        ctx.fill();

        const armDots = Math.round(130 * intensity);
        for (let i = 0; i < armDots; i++) {
          const arm = i % 4;
          const p = i / armDots;
          const radius = p * maxR * 0.72;
          const angle = arm * (Math.PI / 2) + radius * 0.011 + elapsed * 0.22 + (i % 7) * 0.08;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius * 0.58;
          const tw = 0.45 + 0.55 * Math.sin(elapsed * 2.5 + i);
          ctx.fillStyle = hexToRgba(i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? accentColor : secondaryColor || '#38bdf8', tw * 0.8);
          ctx.beginPath();
          ctx.arc(x, y, 1 + (1 - p) * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. REALISTIC ORBITAL RINGS
      if (scene3d === 'rings') {
        ctx.save();
        ctx.translate(width / 2, height / 2);
        const rx = Math.min(width, height) * 0.38;
        [0, 1].forEach((idx) => {
          ctx.save();
          ctx.rotate((idx === 0 ? 0.25 : -0.35) + elapsed * (idx === 0 ? 0.18 : -0.14));
          ctx.strokeStyle = hexToRgba(idx === 0 ? accentColor : secondaryColor || accentColor, 0.42 * glowMult);
          ctx.lineWidth = idx === 0 ? 2.6 : 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * (idx === 0 ? 1.15 : 0.88), rx * (idx === 0 ? 0.42 : 0.32), 0, 0, Math.PI * 2);
          ctx.stroke();
          // Orbiting glowing pearl
          const a = elapsed * (idx === 0 ? 1.1 : -0.85);
          const ox = Math.cos(a) * rx * (idx === 0 ? 1.15 : 0.88);
          const oy = Math.sin(a) * rx * (idx === 0 ? 0.42 : 0.32);
          drawFourPointStar(ctx, ox, oy, 11, idx === 0 ? accentColor : secondaryColor, 0.9);
          ctx.restore();
        });
        ctx.restore();
      }

      // 4. REALISTIC CHRISTMAS TREE WITH MULTICOLOR BLINKING LIGHTS
      if (scene3d === 'christmas-tree') {
        const treeH = Math.min(height * 0.62, 390);
        drawChristmasTree(ctx, width * 0.16, height * 0.94, treeH * 0.78, elapsed, glowMult);
        drawChristmasTree(ctx, width * 0.85, height * 0.96, treeH, elapsed + 1.4, glowMult);
      }

      // 5. REALISTIC FLYING SANTA & REINDEER SLEIGH
      if (scene3d === 'santa-sleigh') {
        drawSantaCaravan(ctx, width, height, elapsed, glowMult);
      }

      // 6. REALISTIC MULTI-DEPTH SNOWFALL
      if (isSnowScene) {
        const wind = Math.sin(elapsed * 0.6) * 24;
        for (let i = 0; i < snowFlakes.length; i++) {
          const f = snowFlakes[i];
          f.y += f.vy * dt;
          f.x += (f.drift + wind * (0.4 + f.depth * 0.3) + Math.sin(elapsed * 1.4 + f.phase) * 14) * dt;
          f.angle += f.spin * dt;
          if (f.y > height + 20) {
            f.y = -18;
            f.x = rand(0, width);
          }
          if (f.x < -24) f.x = width + 22;
          if (f.x > width + 24) f.x = -22;

          ctx.save();
          ctx.translate(f.x, f.y);
          if (f.depth === 2) {
            // Soft foreground out-of-focus bokeh snowflake
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, f.r);
            g.addColorStop(0, `rgba(255,255,255,${f.alpha * glowMult})`);
            g.addColorStop(0.55, `rgba(241,245,249,${f.alpha * 0.45 * glowMult})`);
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, f.r, 0, Math.PI * 2);
            ctx.fill();
          } else if (f.depth === 1) {
            ctx.rotate(f.angle);
            drawSixPointSnowflake(ctx, f.r, f.alpha * (lightBg ? 0.55 : 0.92));
          } else {
            ctx.fillStyle = `rgba(255,255,255,${f.alpha * (lightBg ? 0.45 : 0.85)})`;
            ctx.beginPath();
            ctx.arc(0, 0, f.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 7. REALISTIC AERIAL FIREWORKS / FIRECRACKERS
      if (scene3d === 'fireworks') {
        nextFireworkTimer -= dt;
        if (nextFireworkTimer <= 0 && rockets.length < 4) {
          spawnRocket();
          nextFireworkTimer = rand(0.55, 1.35);
        }
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          r.trail.push({ x: r.x, y: r.y });
          if (r.trail.length > 14) r.trail.shift();
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.vy += 120 * dt;

          // Glowing golden launch trail
          for (let j = 0; j < r.trail.length; j++) {
            const p = j / r.trail.length;
            ctx.fillStyle = hexToRgba('#fde68a', p * 0.85 * glowMult);
            ctx.beginPath();
            ctx.arc(r.trail[j].x, r.trail[j].y, 1.2 + p * 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
          if (r.y <= r.targetY || r.vy >= -25) {
            explodeRocket(r.x, r.y, r.palette);
            rockets.splice(i, 1);
          }
        }
        ctx.save();
        ctx.globalCompositeOperation = lightBg ? 'source-over' : 'lighter';
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.trail.push({ x: sp.x, y: sp.y });
          if (sp.trail.length > 9) sp.trail.shift();
          sp.vx *= Math.pow(0.28, dt);
          sp.vy = sp.vy * Math.pow(0.32, dt) + 82 * dt; // real gravity droop
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.life -= sp.decay * dt;

          if (sp.flash > 0.05) {
            const fg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, 70 * sp.life);
            fg.addColorStop(0, hexToRgba(sp.color, 0.35 * sp.life * glowMult));
            fg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 70 * sp.life, 0, Math.PI * 2);
            ctx.fill();
            sp.flash *= 0.82;
          }

          if (sp.trail.length > 1) {
            ctx.strokeStyle = hexToRgba(sp.color, Math.max(0, sp.life * 0.72 * glowMult));
            ctx.lineWidth = Math.max(1, sp.size * sp.life * 0.7);
            ctx.beginPath();
            ctx.moveTo(sp.trail[0].x, sp.trail[0].y);
            for (let j = 1; j < sp.trail.length; j++) ctx.lineTo(sp.trail[j].x, sp.trail[j].y);
            ctx.stroke();
          }
          ctx.fillStyle = hexToRgba('#ffffff', Math.max(0, sp.life * glowMult));
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, Math.max(0.8, sp.size * sp.life * 0.6), 0, Math.PI * 2);
          ctx.fill();

          if (sp.life <= 0) sparks.splice(i, 1);
        }
        ctx.restore();
      }

      // 8. REALISTIC HOLI GULAL POWDER CLOUDS
      if (scene3d === 'holi-gulal') {
        nextHoliTimer -= dt;
        if (nextHoliTimer <= 0 && holiClouds.length < 22) {
          spawnHoliBurst(false);
          nextHoliTimer = rand(0.85, 1.85);
        }
        for (let i = holiClouds.length - 1; i >= 0; i--) {
          const c = holiClouds[i];
          c.r += (c.maxR - c.r) * 1.45 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.life -= c.decay * dt;
          const alpha = Math.max(0, c.life * (lightBg ? 0.34 : 0.42) * glowMult);
          const cg = ctx.createRadialGradient(c.x, c.y, c.r * 0.08, c.x, c.y, c.r);
          cg.addColorStop(0, hexToRgba(c.color, alpha));
          cg.addColorStop(0.55, hexToRgba(c.color, alpha * 0.5));
          cg.addColorStop(1, hexToRgba(c.color, 0));
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
          ctx.fill();
          if (c.life <= 0) holiClouds.splice(i, 1);
        }
        for (let i = holiSpecks.length - 1; i >= 0; i--) {
          const s = holiSpecks[i];
          s.vx *= Math.pow(0.45, dt);
          s.vy = s.vy * Math.pow(0.55, dt) + 55 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= s.decay * dt;
          ctx.fillStyle = hexToRgba(s.color, Math.max(0, s.life * 0.85));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * (0.4 + s.life * 0.6), 0, Math.PI * 2);
          ctx.fill();
          if (s.life <= 0) holiSpecks.splice(i, 1);
        }
      }

      // 9. REALISTIC 3D-TUMBLING ROSE / BLOSSOM PETALS
      if (scene3d === 'petals') {
        for (let i = 0; i < petals.length; i++) {
          const p = petals[i];
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(elapsed * 1.1 + p.flip) * 28) * dt;
          p.angle += p.spin * dt;
          p.flip += p.flipSpeed * dt;
          if (p.y > height + 24) {
            p.y = -20;
            p.x = rand(0, width);
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.scale(Math.max(0.25, Math.abs(Math.cos(p.flip))), 1);
          const pg = ctx.createRadialGradient(-p.size * 0.2, -p.size * 0.2, 1, 0, 0, p.size);
          pg.addColorStop(0, hexToRgba('#ffffff', p.alpha * 0.85));
          pg.addColorStop(0.35, hexToRgba(p.color, p.alpha));
          pg.addColorStop(1, hexToRgba(p.color, p.alpha * 0.45));
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.75);
          ctx.bezierCurveTo(p.size * 0.8, -p.size * 0.35, p.size * 0.65, p.size * 0.65, 0, p.size * 0.85);
          ctx.bezierCurveTo(-p.size * 0.65, p.size * 0.65, -p.size * 0.8, -p.size * 0.35, 0, -p.size * 0.75);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // 10. REALISTIC MONSOON RAIN & RIPPLES
      if (scene3d === 'rain') {
        ctx.lineCap = 'round';
        for (let i = 0; i < rainDrops.length; i++) {
          const d = rainDrops[i];
          d.y += d.speed * dt;
          d.x -= d.speed * 0.14 * dt;
          if (d.y > height) {
            if (Math.random() < 0.22 && ripples.length < 18) {
              ripples.push({ x: d.x, y: height - rand(8, 42), r: 2, life: 1 });
            }
            d.y = -rand(10, 60);
            d.x = rand(0, width * 1.15);
          }
          ctx.strokeStyle = hexToRgba(lightBg ? '#0284c7' : '#bae6fd', d.alpha * glowMult);
          ctx.lineWidth = d.thick;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.14, d.y + d.len);
          ctx.stroke();
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 38 * dt;
          rp.life -= 1.2 * dt;
          ctx.strokeStyle = hexToRgba('#bae6fd', Math.max(0, rp.life * 0.35));
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (rp.life <= 0) ripples.splice(i, 1);
        }
      }

      // 11. REALISTIC GLOWING SKY LANTERNS / LOTUS GLOW
      if (scene3d === 'lanterns' || scene3d === 'floating-lotus') {
        for (let i = 0; i < lanterns.length; i++) {
          const l = lanterns[i];
          l.y -= l.vy * dt;
          const swayX = l.x + Math.sin(elapsed * 0.7 + l.phase) * l.sway;
          if (l.y < -l.size * 2) {
            l.y = height + l.size * 2;
            l.x = rand(width * 0.05, width * 0.95);
          }
          const aura = ctx.createRadialGradient(swayX, l.y, 2, swayX, l.y, l.size * 2.6);
          aura.addColorStop(0, hexToRgba('#fef08a', 0.45 * glowMult));
          aura.addColorStop(0.5, hexToRgba(accentColor, 0.18 * glowMult));
          aura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(swayX, l.y, l.size * 2.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(swayX, l.y);
          ctx.rotate(Math.sin(elapsed * 0.9 + l.phase) * 0.09);
          const lg = ctx.createLinearGradient(0, -l.size * 0.6, 0, l.size * 0.6);
          lg.addColorStop(0, '#f97316');
          lg.addColorStop(0.55, '#fbbf24');
          lg.addColorStop(1, '#fef9c3');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.roundRect(-l.size * 0.36, -l.size * 0.55, l.size * 0.72, l.size * 1.0, l.size * 0.22);
          ctx.fill();
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.arc(0, l.size * 0.35, l.size * 0.14, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 12. METEOR SHOWER
      if (scene3d === 'meteor-shower') {
        nextMeteorTimer -= dt;
        if (nextMeteorTimer <= 0 && meteors.length < 4) {
          meteors.push({
            x: rand(width * 0.25, width * 1.05),
            y: rand(-40, height * 0.35),
            vx: -rand(340, 560),
            vy: rand(180, 310),
            life: 1,
            len: rand(90, 170),
          });
          nextMeteorTimer = rand(0.55, 1.45);
        }
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.life -= 0.72 * dt;
          const tailX = m.x - (m.vx / Math.hypot(m.vx, m.vy)) * m.len;
          const tailY = m.y - (m.vy / Math.hypot(m.vx, m.vy)) * m.len;
          const mg = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
          mg.addColorStop(0, `rgba(255,255,255,${Math.max(0, m.life * glowMult)})`);
          mg.addColorStop(0.35, hexToRgba(secondaryColor || accentColor, Math.max(0, m.life * 0.65 * glowMult)));
          mg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = mg;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          drawFourPointStar(ctx, m.x, m.y, 9 * m.life, '#ffffff', Math.max(0, m.life));
          if (m.life <= 0 || m.x < -120 || m.y > height + 80) meteors.splice(i, 1);
        }
      }

      // 13. BOKEH ORBS
      if (scene3d === 'bokeh-orbs') {
        ctx.save();
        ctx.globalCompositeOperation = lightBg ? 'multiply' : 'screen';
        for (let i = 0; i < bokehOrbs.length; i++) {
          const b = bokehOrbs[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < -b.r) b.x = width + b.r;
          if (b.x > width + b.r) b.x = -b.r;
          if (b.y < -b.r) b.y = height + b.r;
          if (b.y > height + b.r) b.y = -b.r;
          const pulse = 0.8 + Math.sin(elapsed * 0.8 + b.phase) * 0.2;
          const bg = ctx.createRadialGradient(b.x, b.y, b.r * 0.1, b.x, b.y, b.r * pulse);
          bg.addColorStop(0, hexToRgba(b.color, b.alpha * glowMult));
          bg.addColorStop(0.75, hexToRgba(b.color, b.alpha * 0.35 * glowMult));
          bg.addColorStop(1, hexToRgba(b.color, 0));
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * pulse, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 14. FLOATING HEARTS
      if (scene3d === 'hearts') {
        for (let i = 0; i < hearts.length; i++) {
          const hItem = hearts[i];
          hItem.y -= hItem.vy * dt;
          const hx = hItem.x + Math.sin(elapsed * 1.1 + hItem.phase) * 18;
          if (hItem.y < -40) {
            hItem.y = height + 30;
            hItem.x = rand(0, width);
          }
          ctx.save();
          ctx.translate(hx, hItem.y);
          ctx.rotate(Math.sin(elapsed * 0.9 + hItem.phase) * 0.22);
          const hg = ctx.createRadialGradient(-hItem.size * 0.25, -hItem.size * 0.35, 1, 0, 0, hItem.size);
          hg.addColorStop(0, hexToRgba('#ffffff', hItem.alpha * 0.9));
          hg.addColorStop(0.4, hexToRgba(hItem.color, hItem.alpha));
          hg.addColorStop(1, hexToRgba(hItem.color, hItem.alpha * 0.45));
          ctx.fillStyle = hg;
          drawHeartPath(ctx, hItem.size);
          ctx.fill();
          ctx.restore();
        }
      }

      // 15. TUMBLING METALLIC CONFETTI
      if (scene3d === 'confetti') {
        for (let i = 0; i < confettiPieces.length; i++) {
          const c = confettiPieces[i];
          c.y += c.vy * dt;
          c.x += (c.vx + Math.sin(elapsed * 2 + c.flip) * 16) * dt;
          c.angle += c.spin * dt;
          c.flip += 4.2 * dt;
          if (c.y > height + 20) {
            c.y = -18;
            c.x = rand(0, width);
          }
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.angle);
          ctx.scale(Math.max(0.2, Math.abs(Math.cos(c.flip))), 1);
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
        }
      }

      // 16. CRYSTAL PRISMS
      if (scene3d === 'crystal-prisms') {
        for (let i = 0; i < crystals.length; i++) {
          const cr = crystals[i];
          cr.x += cr.vx * dt;
          cr.y += cr.vy * dt;
          cr.angle += cr.spin * dt;
          if (cr.x < -40) cr.x = width + 40;
          if (cr.x > width + 40) cr.x = -40;
          if (cr.y < -40) cr.y = height + 40;
          if (cr.y > height + 40) cr.y = -40;
          ctx.save();
          ctx.translate(cr.x, cr.y);
          ctx.rotate(cr.angle);
          ctx.fillStyle = hexToRgba(cr.color, 0.22 * glowMult);
          ctx.strokeStyle = hexToRgba('#ffffff', 0.55);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -cr.r);
          ctx.lineTo(cr.r * 0.65, 0);
          ctx.lineTo(0, cr.r);
          ctx.lineTo(-cr.r * 0.65, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-cr.r * 0.65, 0);
          ctx.lineTo(cr.r * 0.65, 0);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 17. CONSTELLATION LINKED NODES
      if (scene3d === 'constellation') {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx * dt;
          n.y += n.vy * dt;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
        }
        ctx.lineWidth = 1;
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const dist = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
            if (dist < 140) {
              ctx.strokeStyle = hexToRgba(accentColor, (1 - dist / 140) * 0.42 * glowMult);
              ctx.beginPath();
              ctx.moveTo(nodes[i].x, nodes[i].y);
              ctx.lineTo(nodes[j].x, nodes[j].y);
              ctx.stroke();
            }
          }
          ctx.fillStyle = hexToRgba('#ffffff', 0.9);
          ctx.beginPath();
          ctx.arc(nodes[i].x, nodes[i].y, nodes[i].r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 18. FULL WHITE SNOW BLIZZARD (Dense snowy blanket + drifting ground snowbanks)
      if (scene3d === 'white-blizzard') {
        const haze = ctx.createLinearGradient(0, 0, 0, height);
        haze.addColorStop(0, lightBg ? 'rgba(224,242,254,0.32)' : 'rgba(241,245,249,0.22)');
        haze.addColorStop(0.65, lightBg ? 'rgba(255,255,255,0.42)' : 'rgba(248,250,252,0.28)');
        haze.addColorStop(1, 'rgba(255,255,255,0.82)');
        ctx.fillStyle = haze;
        ctx.fillRect(0, 0, width, height);

        // Layered pure-white snowdrifts along the bottom
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 24) {
          ctx.lineTo(x, height - 36 - Math.sin(x * 0.008 + elapsed * 0.35) * 14 - Math.cos(x * 0.015) * 8);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
      }

      // 19. GRAND SNOW-COVERED CHRISTMAS FOREST (5 layered trees + lights + gifts)
      if (scene3d === 'grand-christmas-forest') {
        const mist = ctx.createLinearGradient(0, height * 0.55, 0, height);
        mist.addColorStop(0, 'rgba(241,245,249,0)');
        mist.addColorStop(1, 'rgba(241,245,249,0.26)');
        ctx.fillStyle = mist;
        ctx.fillRect(0, height * 0.55, width, height * 0.45);

        const baseTreeH = Math.min(height * 0.62, 390);
        // Back misty pines
        drawChristmasTree(ctx, width * 0.32, height * 0.94, baseTreeH * 0.54, elapsed + 0.7, glowMult * 0.75);
        drawChristmasTree(ctx, width * 0.52, height * 0.92, baseTreeH * 0.48, elapsed + 2.1, glowMult * 0.68);
        drawChristmasTree(ctx, width * 0.7, height * 0.94, baseTreeH * 0.58, elapsed + 1.3, glowMult * 0.8);
        // Hero foreground pines
        drawChristmasTree(ctx, width * 0.12, height * 0.97, baseTreeH * 0.92, elapsed, glowMult);
        drawChristmasTree(ctx, width * 0.88, height * 0.97, baseTreeH * 1.0, elapsed + 1.7, glowMult);

        // Snowy rolling hill base
        ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 28) {
          ctx.lineTo(x, height - 22 - Math.sin(x * 0.01) * 10);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        // Tiny glowing wrapped gift silhouettes nestled under trees
        [
          [width * 0.16, '#dc2626', '#fde047', 18],
          [width * 0.195, '#0284c7', '#ffffff', 14],
          [width * 0.82, '#dc2626', '#fde047', 20],
          [width * 0.785, '#16a34a', '#fde047', 15],
        ].forEach(([gx, bodyCol, ribCol, sz]) => {
          const gy = height - 18 - sz;
          ctx.fillStyle = bodyCol;
          ctx.fillRect(gx - sz / 2, gy, sz, sz);
          ctx.fillStyle = ribCol;
          ctx.fillRect(gx - 2, gy, 4, sz);
          ctx.fillRect(gx - sz / 2, gy + sz / 2 - 2, sz, 4);
        });
      }

      // 20. LIVING FLAME & CAMPFIRE EMBERS
      if (scene3d === 'living-flame') {
        const pulseGlow = 0.82 + Math.sin(elapsed * 5.2) * 0.16;
        const warmRoom = ctx.createRadialGradient(width / 2, height * 0.96, 16, width / 2, height * 0.75, Math.max(width, height) * 0.68);
        warmRoom.addColorStop(0, `rgba(254,240,138,${0.48 * glowMult * pulseGlow})`);
        warmRoom.addColorStop(0.28, `rgba(249,115,22,${0.32 * glowMult * pulseGlow})`);
        warmRoom.addColorStop(0.6, `rgba(185,28,28,${0.16 * glowMult})`);
        warmRoom.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = warmRoom;
        ctx.fillRect(0, 0, width, height);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tongues = Math.max(9, Math.round(width / 90));
        for (let i = 0; i < tongues; i++) {
          const fx = (i + 0.5) * (width / tongues);
          const wave = Math.sin(elapsed * 4.4 + i * 1.15) * 18;
          const fh = (height * (0.22 + (i % 3) * 0.08)) * (0.86 + Math.sin(elapsed * 6.2 + i * 0.9) * 0.18);
          const fw = Math.max(46, width / tongues * 0.92);

          // Outer crimson-orange plume
          const og = ctx.createLinearGradient(fx, height, fx + wave * 0.4, height - fh);
          og.addColorStop(0, 'rgba(239,68,68,0.82)');
          og.addColorStop(0.45, 'rgba(249,115,22,0.58)');
          og.addColorStop(0.82, 'rgba(251,191,36,0.28)');
          og.addColorStop(1, 'rgba(251,191,36,0)');
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.moveTo(fx - fw * 0.55, height + 10);
          ctx.quadraticCurveTo(fx - fw * 0.25 + wave * 0.3, height - fh * 0.55, fx + wave, height - fh);
          ctx.quadraticCurveTo(fx + fw * 0.25 + wave * 0.3, height - fh * 0.52, fx + fw * 0.55, height + 10);
          ctx.closePath();
          ctx.fill();

          // Inner white-gold hot core
          const ig = ctx.createLinearGradient(fx, height, fx + wave * 0.3, height - fh * 0.55);
          ig.addColorStop(0, 'rgba(255,255,235,0.85)');
          ig.addColorStop(0.55, 'rgba(253,224,71,0.45)');
          ig.addColorStop(1, 'rgba(249,115,22,0)');
          ctx.fillStyle = ig;
          ctx.beginPath();
          ctx.moveTo(fx - fw * 0.28, height + 6);
          ctx.quadraticCurveTo(fx + wave * 0.35, height - fh * 0.56, fx + fw * 0.28, height + 6);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Swirling rising golden embers
        for (let i = 0; i < flameEmbers.length; i++) {
          const e = flameEmbers[i];
          e.y -= e.vy * dt;
          e.x += (e.vx + Math.sin(elapsed * 3.5 + i) * 28) * dt;
          e.life -= e.decay * dt;
          if (e.life <= 0 || e.y < -12) {
            e.x = rand(width * 0.04, width * 0.96);
            e.y = height + rand(2, 18);
            e.life = rand(0.6, 1);
          }
          ctx.fillStyle = hexToRgba(e.hue, Math.max(0, e.life * glowMult));
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * e.life, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 21. FLOWING WATER & SHIMMERING WAVES
      if (scene3d === 'water-flow') {
        const layers = [
          { yPct: 0.62, amp: 24, freq: 0.0042, spd: 1.05, c1: 'rgba(14,165,233,0.22)', c2: 'rgba(2,132,199,0.08)' },
          { yPct: 0.72, amp: 20, freq: 0.0058, spd: -1.35, c1: 'rgba(34,211,238,0.28)', c2: 'rgba(3,105,161,0.18)' },
          { yPct: 0.82, amp: 16, freq: 0.0074, spd: 1.65, c1: 'rgba(125,211,252,0.34)', c2: 'rgba(14,116,144,0.32)' },
          { yPct: 0.9, amp: 12, freq: 0.009, spd: -1.9, c1: 'rgba(224,242,254,0.42)', c2: 'rgba(2,132,199,0.38)' },
        ];
        // Diagonal caustic shimmer shafts
        ctx.save();
        for (let r = 0; r < 5; r++) {
          const rx = ((r * width) / 4.2 + Math.sin(elapsed * 0.4 + r) * 45) % (width + 120) - 60;
          const rg = ctx.createLinearGradient(rx, 0, rx + 90, height * 0.78);
          rg.addColorStop(0, `rgba(186,230,253,${0.12 * glowMult})`);
          rg.addColorStop(1, 'rgba(186,230,253,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx + 64, 0);
          ctx.lineTo(rx + 180, height * 0.8);
          ctx.lineTo(rx + 56, height * 0.8);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        layers.forEach((wl, idx) => {
          const baseY = height * wl.yPct;
          const wg = ctx.createLinearGradient(0, baseY - wl.amp, 0, height);
          wg.addColorStop(0, wl.c1);
          wg.addColorStop(1, wl.c2);
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.moveTo(0, height);
          for (let x = 0; x <= width; x += 18) {
            const y =
              baseY +
              Math.sin(x * wl.freq + elapsed * wl.spd + idx) * wl.amp +
              Math.cos(x * wl.freq * 1.8 - elapsed * wl.spd * 0.7) * (wl.amp * 0.35);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(width, height);
          ctx.closePath();
          ctx.fill();

          // Luminous foam crest
          ctx.strokeStyle = `rgba(240,249,255,${(0.32 + idx * 0.12) * glowMult})`;
          ctx.lineWidth = idx === 3 ? 2.4 : 1.5;
          ctx.beginPath();
          for (let x = 0; x <= width; x += 18) {
            const y =
              baseY +
              Math.sin(x * wl.freq + elapsed * wl.spd + idx) * wl.amp +
              Math.cos(x * wl.freq * 1.8 - elapsed * wl.spd * 0.7) * (wl.amp * 0.35);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });

        // Translucent drifting spray droplets
        for (let i = 0; i < waterDroplets.length; i++) {
          const d = waterDroplets[i];
          d.x += d.vx * dt;
          d.y += d.vy * dt + Math.sin(elapsed * 2 + d.phase) * 14 * dt;
          if (d.x > width + 20 || d.y < height * 0.35) {
            d.x = rand(-20, width * 0.8);
            d.y = rand(height * 0.65, height * 0.96);
          }
          ctx.fillStyle = `rgba(224,242,254,${d.alpha * glowMult})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 22. MIDNIGHT THUNDER & LIGHTNING STORM
      if (scene3d === 'lightning-storm') {
        nextLightningTimer -= dt;
        if (nextLightningTimer <= 0) {
          lightningFlash = 0.85;
          const startX = rand(width * 0.18, width * 0.82);
          const segs = [{ x: startX, y: 0 }];
          let cx = startX;
          let cy = 0;
          while (cy < height * 0.72) {
            cx += rand(-42, 42);
            cy += rand(28, 56);
            segs.push({ x: cx, y: cy });
          }
          lightningBolt = segs;
          nextLightningTimer = rand(2.2, 4.8);
        }
        if (lightningFlash > 0.02) {
          ctx.fillStyle = `rgba(224, 242, 254, ${lightningFlash * 0.38})`;
          ctx.fillRect(0, 0, width, height);
          if (lightningBolt && lightningFlash > 0.25) {
            ctx.save();
            ctx.strokeStyle = `rgba(255,255,255,${lightningFlash})`;
            ctx.lineWidth = 3.2;
            ctx.shadowColor = '#7dd3fc';
            ctx.shadowBlur = 24;
            ctx.beginPath();
            ctx.moveTo(lightningBolt[0].x, lightningBolt[0].y);
            for (let i = 1; i < lightningBolt.length; i++) {
              ctx.lineTo(lightningBolt[i].x, lightningBolt[i].y);
            }
            ctx.stroke();
            ctx.restore();
          }
          lightningFlash *= Math.pow(0.03, dt);
        }
        ctx.lineCap = 'round';
        for (let i = 0; i < stormDrops.length; i++) {
          const d = stormDrops[i];
          d.y += d.speed * dt;
          d.x -= d.speed * 0.22 * dt;
          if (d.y > height) {
            d.y = -rand(10, 60);
            d.x = rand(0, width * 1.25);
          }
          ctx.strokeStyle = `rgba(186,230,253,${d.alpha * glowMult})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.22, d.y + d.len);
          ctx.stroke();
        }
      }

      // 23. MAGICAL FIREFLY MEADOW
      if (scene3d === 'firefly-meadow') {
        for (let i = 0; i < fireflies.length; i++) {
          const f = fireflies[i];
          f.x += (f.vx + Math.sin(elapsed * 0.8 + f.phase) * 16) * dt;
          f.y += (f.vy + Math.cos(elapsed * 0.65 + f.phase) * 12) * dt;
          if (f.x < 0 || f.x > width) f.vx *= -1;
          if (f.y < height * 0.08 || f.y > height * 0.94) f.vy *= -1;
          const glow = 0.22 + Math.max(0, Math.sin(elapsed * f.speed + f.phase)) * 0.78;
          const fg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 5.2);
          fg.addColorStop(0, `rgba(254,249,195,${glow * glowMult})`);
          fg.addColorStop(0.35, `rgba(163,230,53,${glow * 0.55 * glowMult})`);
          fg.addColorStop(1, 'rgba(163,230,53,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255,255,240,${glow})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        // Gentle swaying grass silhouettes
        ctx.strokeStyle = lightBg ? 'rgba(6,78,59,0.28)' : 'rgba(2,44,34,0.85)';
        ctx.lineWidth = 2.4;
        for (let gx = 8; gx < width; gx += 18) {
          const gh = 22 + ((gx * 13) % 34);
          const sway = Math.sin(elapsed * 1.4 + gx * 0.05) * 9;
          ctx.beginPath();
          ctx.moveTo(gx, height);
          ctx.quadraticCurveTo(gx + sway * 0.4, height - gh * 0.5, gx + sway, height - gh);
          ctx.stroke();
        }
      }

      // 24. UNDERWATER OCEAN LIGHT & IRIDESCENT BUBBLES
      if (scene3d === 'underwater-bubbles') {
        for (let r = 0; r < 6; r++) {
          const rx = ((r * width) / 5.2) + Math.sin(elapsed * 0.35 + r) * 32;
          const sg = ctx.createLinearGradient(rx, 0, rx + 70, height);
          sg.addColorStop(0, `rgba(103,232,249,${0.16 * glowMult})`);
          sg.addColorStop(1, 'rgba(6,182,212,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx + 48, 0);
          ctx.lineTo(rx + 140, height);
          ctx.lineTo(rx + 28, height);
          ctx.closePath();
          ctx.fill();
        }
        for (let i = 0; i < oceanBubbles.length; i++) {
          const b = oceanBubbles[i];
          b.y -= b.vy * dt;
          const bx = b.x + Math.sin(elapsed * 1.5 + b.phase) * b.sway;
          if (b.y < -b.r * 2) {
            b.y = height + b.r * 2;
            b.x = rand(0, width);
          }
          ctx.strokeStyle = `rgba(224,242,254,${0.55 * glowMult})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(255,255,255,${0.48 * glowMult})`;
          ctx.beginPath();
          ctx.arc(bx - b.r * 0.32, b.y - b.r * 0.32, Math.max(1.5, b.r * 0.22), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 25. GOLDEN CATHEDRAL SUNBEAMS
      if (scene3d === 'golden-sunbeams') {
        ctx.save();
        ctx.globalCompositeOperation = lightBg ? 'multiply' : 'screen';
        for (let b = 0; b < 5; b++) {
          const startX = -width * 0.1 + b * width * 0.18 + Math.sin(elapsed * 0.28 + b) * 38;
          const bg = ctx.createLinearGradient(startX, 0, startX + width * 0.36, height);
          bg.addColorStop(0, `rgba(254,240,138,${0.26 * glowMult})`);
          bg.addColorStop(0.55, `rgba(251,191,36,${0.12 * glowMult})`);
          bg.addColorStop(1, 'rgba(251,191,36,0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(startX, 0);
          ctx.lineTo(startX + 86, 0);
          ctx.lineTo(startX + width * 0.45 + 160, height);
          ctx.lineTo(startX + width * 0.45 - 60, height);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        for (let i = 0; i < sunMotes.length; i++) {
          const m = sunMotes[i];
          m.x += m.vx * dt;
          m.y += (m.vy + Math.sin(elapsed + m.phase) * 8) * dt;
          if (m.x > width + 10) m.x = -10;
          if (m.y > height + 10) m.y = -10;
          if (m.y < -10) m.y = height + 10;
          const a = 0.35 + Math.max(0, Math.sin(elapsed * 2 + m.phase)) * 0.6;
          ctx.fillStyle = `rgba(254,240,138,${a * glowMult})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 26. SAKURA CHERRY BLOSSOM WIND VORTEX
      if (scene3d === 'cherry-blossom-wind') {
        for (let i = 0; i < sakuraPetals.length; i++) {
          const p = sakuraPetals[i];
          p.x += (p.vx + Math.sin(elapsed * 1.4 + p.flip) * 44) * dt;
          p.y += (p.vy + Math.cos(elapsed * 1.1 + p.angle) * 26) * dt;
          p.angle += p.spin * dt;
          p.flip += 2.6 * dt;
          if (p.x > width + 24 || p.y > height + 24) {
            p.x = rand(-80, width * 0.3);
            p.y = rand(-40, height * 0.8);
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.scale(Math.max(0.25, Math.abs(Math.cos(p.flip))), 1);
          ctx.fillStyle = hexToRgba(p.color, 0.86);
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.4, p.size * 0.6, p.size * 0.7, 0, p.size * 0.9);
          ctx.bezierCurveTo(-p.size * 0.6, p.size * 0.7, -p.size * 0.9, -p.size * 0.4, 0, -p.size);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // 27. LIQUID SILK LAVA FLOW
      if (scene3d === 'lava-lamp-aura') {
        ctx.save();
        ctx.globalCompositeOperation = lightBg ? 'multiply' : 'screen';
        for (let i = 0; i < lavaBlobs.length; i++) {
          const b = lavaBlobs[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < b.r * 0.2 || b.x > width - b.r * 0.2) b.vx *= -1;
          if (b.y < b.r * 0.2 || b.y > height - b.r * 0.2) b.vy *= -1;
          const stretch = 0.86 + Math.sin(elapsed * 0.9 + b.phase) * 0.22;
          const bg = ctx.createRadialGradient(b.x, b.y, b.r * 0.1, b.x, b.y, b.r * stretch);
          bg.addColorStop(0, hexToRgba(b.color, 0.46 * glowMult));
          bg.addColorStop(0.65, hexToRgba(b.color, 0.2 * glowMult));
          bg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * stretch, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 28. GOLDEN SPARK WATERFALL
      if (scene3d === 'golden-spark-waterfall') {
        ctx.save();
        ctx.globalCompositeOperation = lightBg ? 'source-over' : 'lighter';
        for (let i = 0; i < waterfallSparks.length; i++) {
          const s = waterfallSparks[i];
          s.y += s.vy * dt;
          if (s.y - s.len > height) {
            s.y = -rand(10, 80);
            s.x = rand(0, width);
          }
          const wg = ctx.createLinearGradient(s.x, s.y, s.x, s.y - s.len);
          wg.addColorStop(0, hexToRgba(s.color, s.alpha * glowMult));
          wg.addColorStop(1, 'rgba(253,224,71,0)');
          ctx.strokeStyle = wg;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - s.len);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
          ctx.fillStyle = hexToRgba('#ffffff', s.alpha * glowMult);
          ctx.beginPath();
          ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 29. GOLDEN AUTUMN LEAVES
      if (scene3d === 'autumn-leaves') {
        for (let i = 0; i < autumnLeaves.length; i++) {
          const l = autumnLeaves[i];
          l.y += l.vy * dt;
          l.x += (l.vx + Math.sin(elapsed * 1.3 + l.flip) * 32) * dt;
          l.angle += l.spin * dt;
          l.flip += 2.2 * dt;
          if (l.y > height + 24) {
            l.y = -24;
            l.x = rand(0, width);
          }
          if (l.x > width + 28) l.x = -24;
          ctx.save();
          ctx.translate(l.x, l.y);
          ctx.rotate(l.angle);
          ctx.scale(Math.max(0.28, Math.abs(Math.cos(l.flip))), 1);
          ctx.fillStyle = hexToRgba(l.color, 0.88);
          ctx.beginPath();
          ctx.moveTo(0, -l.size);
          ctx.quadraticCurveTo(l.size * 0.85, -l.size * 0.2, 0, l.size);
          ctx.quadraticCurveTo(-l.size * 0.85, -l.size * 0.2, 0, -l.size);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -l.size * 0.75);
          ctx.lineTo(0, l.size * 0.85);
          ctx.stroke();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    const handleVisibilityChange = () => {
      isHidden = document.visibilityState === 'hidden';
      if (isHidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (!isHidden) {
      rafId = requestAnimationFrame(frame);
    }
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion, scene3d, accentColor, secondaryColor, atmosphereSpeed, atmosphereGlow, motionIntensity, lightBg]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
