import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Gift, Flame, Mail, Lock, Unlock, Sparkles, Stamp, Timer } from 'lucide-react';
import { playPopSound, playSparkleChime, playTapTick } from '../../utils/soundEffects';

function ScratchCardReveal({ accent, recipientName, onComplete }) {
  const canvasRef = useRef(null);
  const [scratchedPct, setScratchedPct] = useState(0);
  const drawingRef = useRef(false);
  const doneRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, accent);
    grad.addColorStop(0.5, '#fde68a');
    grad.addColorStop(1, accent);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(15, 12, 20, 0.78)';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SCRATCH FOIL TO REVEAL', canvas.width / 2, canvas.height / 2 - 4);
    ctx.font = '12px sans-serif';
    ctx.fillText(`Surprise for ${recipientName}`, canvas.width / 2, canvas.height / 2 + 18);
  }, [accent, recipientName]);

  const scratchAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas || doneRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const totalPixels = img.length / 4;
    for (let i = 3; i < img.length; i += 16) {
      if (img[i] < 128) cleared++;
    }
    const pct = Math.min(100, Math.round((cleared / (totalPixels / 4)) * 100));
    setScratchedPct(pct);
    if (pct >= 36 && !doneRef.current) {
      doneRef.current = true;
      onComplete();
    }
  };

  return (
    <div className="mt-8 flex flex-col items-center space-y-4">
      <motion.div
        whileHover={{ scale: 1.02 }}
        transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        className="relative h-40 w-[min(80vw,18rem)] overflow-hidden rounded-3xl border border-white/25 bg-black/55 shadow-2xl"
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
          <Sparkles className="h-8 w-8 animate-pulse" style={{ color: accent }} />
          <p className="mt-2 text-sm font-bold text-white">Unlocking Your Experience...</p>
        </div>
        <canvas
          ref={canvasRef}
          width={288}
          height={160}
          onMouseDown={() => { drawingRef.current = true; playTapTick(); }}
          onMouseUp={() => { drawingRef.current = false; }}
          onMouseLeave={() => { drawingRef.current = false; }}
          onMouseMove={(e) => { if (drawingRef.current) scratchAt(e.clientX, e.clientY); }}
          onTouchStart={(e) => { drawingRef.current = true; playTapTick(); scratchAt(e.touches[0].clientX, e.touches[0].clientY); }}
          onTouchMove={(e) => { scratchAt(e.touches[0].clientX, e.touches[0].clientY); }}
          className="relative z-10 h-full w-full cursor-crosshair touch-none"
        />
      </motion.div>
      <div className="flex items-center gap-3 text-xs opacity-85">
        <span>Scratched: {scratchedPct}%</span>
        <button
          type="button"
          onClick={() => {
            if (!doneRef.current) {
              doneRef.current = true;
              onComplete();
            }
          }}
          className="rounded-full border border-white/25 bg-black/35 px-3 py-1 text-[11px] font-semibold text-white hover:bg-black/55"
        >
          Tap to Scratch All
        </button>
      </div>
    </div>
  );
}

export default function SurpriseReveal({
  revealType = 'GIFT_BOX',
  recipientName = 'You',
  senderName = 'Someone Special',
  accent = '#e5b84b',
  onReveal,
}) {
  const [candlesLit, setCandlesLit] = useState([true, true, true]);
  const [diyasLit, setDiyasLit] = useState([false, false, false]);
  const [countdownNum, setCountdownNum] = useState(null);
  const [opening, setOpening] = useState(false);

  const triggerReveal = () => {
    if (opening) return;
    setOpening(true);
    playPopSound();
    playSparkleChime(1);
    confetti({
      particleCount: 105,
      spread: 85,
      origin: { y: 0.6 },
      colors: [accent, '#fb7185', '#ffffff', '#818cf8', '#34d399'],
    });
    setTimeout(() => {
      onReveal();
    }, 620);
  };

  const blowCandle = (idx) => {
    if (!candlesLit[idx]) return;
    playTapTick();
    const next = [...candlesLit];
    next[idx] = false;
    setCandlesLit(next);
    if (next.every((c) => !c)) {
      triggerReveal();
    }
  };

  const lightDiya = (idx) => {
    if (diyasLit[idx]) return;
    playSparkleChime(idx);
    const next = [...diyasLit];
    next[idx] = true;
    setDiyasLit(next);
    if (next.every(Boolean)) {
      triggerReveal();
    }
  };

  const startCountdown = () => {
    if (countdownNum !== null) return;
    playTapTick();
    setCountdownNum(3);
    setTimeout(() => { playTapTick(); setCountdownNum(2); }, 500);
    setTimeout(() => { playTapTick(); setCountdownNum(1); }, 1000);
    setTimeout(() => {
      setCountdownNum(0);
      triggerReveal();
    }, 1500);
  };

  const initial = (senderName || recipientName || 'W').charAt(0).toUpperCase();

  return (
    <div className="relative z-10 flex min-h-[430px] flex-col items-center justify-center text-center px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-full border border-white/15 bg-black/45 px-4 py-1.5 backdrop-blur-md"
      >
        <p className="text-xs uppercase tracking-[0.22em] font-semibold" style={{ color: accent }}>
          A Personalised Surprise For {recipientName}
        </p>
      </motion.div>

      {revealType === 'CANDLES' ? (
        <div className="mt-8 flex flex-col items-center">
          <div className="flex items-end gap-5 rounded-3xl border border-white/20 bg-black/40 px-8 py-7 backdrop-blur-xl shadow-2xl">
            {candlesLit.map((lit, idx) => (
              <motion.button
                key={idx}
                type="button"
                onClick={() => blowCandle(idx)}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 360, damping: 16 }}
                className="group flex flex-col items-center focus:outline-none cursor-pointer"
              >
                <div className="relative mb-1 flex h-8 w-8 items-center justify-center">
                  {lit ? (
                    <motion.div
                      animate={{ scale: [1, 1.18, 0.94, 1], rotate: [-3, 3, -2, 0] }}
                      transition={{ duration: 0.85, repeat: Infinity }}
                    >
                      <Flame className="h-7 w-7 text-amber-400 drop-shadow-[0_0_14px_rgba(251,191,36,0.95)]" />
                    </motion.div>
                  ) : (
                    <motion.span
                      initial={{ opacity: 0.9, y: 4, scale: 0.7 }}
                      animate={{ opacity: 0, y: -18, scale: 1.4 }}
                      transition={{ duration: 0.7 }}
                      className="text-xs text-slate-300"
                    >
                      💨
                    </motion.span>
                  )}
                </div>
                <div className="h-14 w-4 rounded-t-full bg-gradient-to-b from-rose-300 to-amber-200 border border-white/30 shadow-inner" />
              </motion.button>
            ))}
          </div>
          <p className="mt-5 rounded-full bg-black/40 px-4 py-1 text-xs font-medium text-white backdrop-blur-md">
            Tap each candle flame to blow them out ({candlesLit.filter(Boolean).length} left)
          </p>
        </div>
      ) : revealType === 'DIYA_LIGHT' ? (
        <div className="mt-8 flex flex-col items-center">
          <div className="flex items-end gap-5 rounded-3xl border border-amber-400/25 bg-black/40 px-8 py-7 backdrop-blur-xl shadow-2xl">
            {diyasLit.map((lit, idx) => (
              <motion.button
                key={idx}
                type="button"
                onClick={() => lightDiya(idx)}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 360, damping: 16 }}
                className="group flex flex-col items-center focus:outline-none cursor-pointer"
              >
                <motion.div
                  animate={lit ? { scale: [1, 1.22, 0.96, 1], opacity: 1 } : { scale: 0.75, opacity: 0.35 }}
                  transition={{ duration: 1.0, repeat: lit ? Infinity : 0 }}
                  className="mb-1 flex h-9 w-9 items-center justify-center"
                >
                  <Flame
                    className={`h-8 w-8 ${
                      lit
                        ? 'text-amber-300 drop-shadow-[0_0_18px_rgba(251,191,36,1)]'
                        : 'text-slate-400 group-hover:text-amber-300'
                    }`}
                  />
                </motion.div>
                <div
                  className="h-5 w-12 rounded-b-full border border-amber-300/40 transition-all"
                  style={{
                    background: lit ? accent : '#78350f',
                    boxShadow: lit ? `0 0 22px ${accent}` : 'none',
                  }}
                />
              </motion.button>
            ))}
          </div>
          <p className="mt-5 rounded-full bg-black/40 px-4 py-1 text-xs font-medium text-white backdrop-blur-md">
            Tap each lamp to light the festive diyas ({diyasLit.filter((d) => !d).length} left)
          </p>
        </div>
      ) : revealType === 'SCRATCH_CARD' ? (
        <ScratchCardReveal accent={accent} recipientName={recipientName} onComplete={triggerReveal} />
      ) : revealType === 'COUNTDOWN_POP' ? (
        <motion.button
          type="button"
          onClick={startCountdown}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 340, damping: 16 }}
          className="mt-8 flex h-40 w-40 flex-col items-center justify-center rounded-full border-2 bg-black/45 backdrop-blur-xl shadow-2xl cursor-pointer"
          style={{ borderColor: accent, boxShadow: `0 0 55px ${accent}55` }}
        >
          {countdownNum === null ? (
            <>
              <Timer className="h-12 w-12" style={{ color: accent }} />
              <span className="mt-2 text-xs font-bold uppercase tracking-wider text-white">Tap to Launch</span>
            </>
          ) : (
            <motion.span
              key={countdownNum}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1.1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              className="font-display text-6xl font-bold"
              style={{ color: accent }}
            >
              {countdownNum > 0 ? countdownNum : '🎉'}
            </motion.span>
          )}
        </motion.button>
      ) : revealType === 'CURTAIN' ? (
        <div className="mt-8 flex flex-col items-center">
          <motion.button
            type="button"
            onClick={triggerReveal}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="relative flex h-44 w-[min(80vw,18rem)] overflow-hidden rounded-3xl border border-white/25 shadow-glow cursor-pointer"
          >
            <motion.div
              animate={opening ? { x: '-100%' } : { x: 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              className="h-full w-1/2 bg-gradient-to-r from-rose-950 via-rose-800 to-rose-900 border-r border-amber-300/30"
            />
            <motion.div
              animate={opening ? { x: '100%' } : { x: 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              className="h-full w-1/2 bg-gradient-to-l from-rose-950 via-rose-800 to-rose-900 border-l border-amber-300/30"
            />
            <span className="absolute inset-0 flex items-center justify-center font-serif text-lg font-bold text-amber-200 drop-shadow">
              Tap to Draw Curtains
            </span>
          </motion.button>
        </div>
      ) : revealType === 'WAX_SEAL' ? (
        <motion.button
          type="button"
          onClick={triggerReveal}
          whileHover={{ scale: 1.09, rotate: -4 }}
          whileTap={{ scale: 0.88 }}
          animate={opening ? { scale: 1.4, opacity: 0, rotate: 22 } : { y: [0, -6, 0] }}
          transition={
            opening
              ? { duration: 0.45 }
              : { y: { duration: 2.5, repeat: Infinity }, type: 'spring', stiffness: 300, damping: 15 }
          }
          className="mt-8 flex h-40 w-40 flex-col items-center justify-center rounded-full border-4 border-amber-200/45 bg-gradient-to-br from-rose-700 via-rose-800 to-rose-950 shadow-2xl cursor-pointer"
          style={{ boxShadow: `0 0 55px ${accent}55` }}
        >
          <span className="font-serif text-4xl font-bold text-amber-200">{initial}</span>
          <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-amber-100">
            <Stamp className="h-3 w-3" /> Break Seal
          </span>
        </motion.button>
      ) : (
        <motion.button
          type="button"
          onClick={triggerReveal}
          whileHover={{ scale: 1.08, y: -4 }}
          whileTap={{ scale: 0.88 }}
          animate={
            opening
              ? { scale: 1.32, opacity: 0, rotate: revealType === 'ENVELOPE' ? -8 : 8 }
              : { y: [0, -8, 0] }
          }
          transition={
            opening
              ? { duration: 0.48 }
              : { y: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }, type: 'spring', stiffness: 320, damping: 14 }
          }
          className="mt-8 flex h-36 w-36 flex-col items-center justify-center rounded-3xl border border-white/25 bg-black/45 backdrop-blur-xl shadow-glow cursor-pointer"
          style={{ boxShadow: `0 0 50px ${accent}44` }}
        >
          {revealType === 'ENVELOPE' && <Mail className="h-14 w-14" style={{ color: accent }} />}
          {revealType === 'HEART_LOCK' &&
            (opening ? (
              <Unlock className="h-14 w-14 text-rose-400" />
            ) : (
              <Lock className="h-14 w-14 text-rose-400" />
            ))}
          {revealType === 'GIFT_BOX' && <Gift className="h-14 w-14" style={{ color: accent }} />}
          <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} />
            {revealType === 'ENVELOPE'
              ? 'Unseal Letter'
              : revealType === 'HEART_LOCK'
              ? 'Unlock Heart'
              : 'Open Gift'}
          </span>
        </motion.button>
      )}
    </div>
  );
}
