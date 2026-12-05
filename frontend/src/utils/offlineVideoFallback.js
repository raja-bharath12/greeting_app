import { getSafeTextPalette, parseThemeConfig } from './themeUtils';

function wrapLines(ctx, text, maxWidth, maxLines = 12) {
  const lines = [];
  if (!text) return lines;
  for (const para of String(text).replace(/\r/g, '').split('\n')) {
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

/**
 * Browser-side HTML5 Canvas + MediaRecorder fallback used only when server FFmpeg is absent.
 */
export async function recordGreetingCanvasVideo(greeting, onProgress) {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error('This browser does not support offline video recording.');
  }

  const cfg = parseThemeConfig(greeting?.themeConfigJson);
  const palette = getSafeTextPalette(cfg);
  const width = 1280;
  const height = 720;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const mimeCandidates = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';

  const stream = canvas.captureStream(30);
  const recorder = chosenMime
    ? new MediaRecorder(stream, { mimeType: chosenMime, videoBitsPerSecond: 3_000_000 })
    : new MediaRecorder(stream);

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

  const totalMs = 8000;
  const start = performance.now();
  const occasion = (greeting?.occasionName || 'CELEBRATION').toUpperCase();
  const recipient = greeting?.recipientName || 'Dear Friend';
  const sender = greeting?.senderName || 'Someone Special';
  const message = greeting?.message || '';

  const sparkles = Array.from({ length: 36 }, (_, i) => ({
    x: (i * 97) % width,
    y: (i * 53) % height,
    r: 2 + (i % 4),
    speed: 0.4 + (i % 5) * 0.25,
  }));

  recorder.start(250);

  return new Promise((resolve, reject) => {
    const drawFrame = (now) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / totalMs);
      if (onProgress) onProgress(Math.round(progress * 100));

      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, cfg.bg || '#0f0c14');
      grad.addColorStop(1, palette.lightBg ? '#fef3c7' : '#1b1430');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle floating sparkles
      sparkles.forEach((sp) => {
        const sy = (sp.y - (elapsed * 0.04 * sp.speed)) % height;
        const drawY = sy < 0 ? sy + height : sy;
        ctx.fillStyle = `${cfg.accent || '#fbbf24'}66`;
        ctx.beginPath();
        ctx.arc(sp.x, drawY, sp.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Ornamental border
      ctx.strokeStyle = cfg.accent || '#fbbf24';
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 36, width - 72, height - 72);

      ctx.textAlign = 'center';
      if (progress < 0.30) {
        // Scene 1: Title
        ctx.fillStyle = cfg.accent || '#fbbf24';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText(occasion, width / 2, 230);

        ctx.fillStyle = palette.primaryText;
        ctx.font = 'bold 68px serif';
        ctx.fillText(`For ${recipient}`, width / 2, 345);

        ctx.fillStyle = palette.secondaryText;
        ctx.font = '28px sans-serif';
        ctx.fillText(`From ${sender}`, width / 2, 425);
      } else if (progress < 0.80) {
        // Scene 2: Message
        ctx.fillStyle = cfg.accent || '#fbbf24';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(`DEAR ${recipient.toUpperCase()}`, width / 2, 130);

        ctx.fillStyle = palette.primaryText;
        ctx.font = '32px sans-serif';
        const lines = wrapLines(ctx, message, width - 220, 9);
        let y = 215;
        lines.forEach((ln) => {
          ctx.fillText(ln, width / 2, y);
          y += 48;
        });
      } else {
        // Scene 3: Closing
        ctx.fillStyle = palette.secondaryText;
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText('WITH WARMTH FROM', width / 2, 300);

        ctx.fillStyle = cfg.accent || '#fbbf24';
        ctx.font = 'bold 62px serif';
        ctx.fillText(sender, width / 2, 390);
      }

      if (elapsed < totalMs) {
        requestAnimationFrame(drawFrame);
      } else {
        recorder.stop();
        donePromise.then(resolve).catch(reject);
      }
    };

    requestAnimationFrame(drawFrame);
  });
}
