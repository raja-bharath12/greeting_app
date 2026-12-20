import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Gift, Flame, Mail, Lock, Unlock, Sparkles, Stamp, Sun, Lightbulb, Mic, MicOff, Wind, Snowflake, Star
} from 'lucide-react';
import { playPopSound, playSparkleChime, playTapTick } from '../../utils/soundEffects';

function resolveRitualType(raw) {
  switch (raw) {
    case 'CANDLES':
      return 'CANDLE_BLOW_WISH';
    case 'DIYA_LIGHT':
      return 'DIYA_AURA';
    case 'SCRATCH_CARD':
      return 'FROST_MELT';
    case 'COUNTDOWN_POP':
      return 'FIREWORK_IGNITE';
    case 'CURTAIN':
      return 'CURTAIN_SPOTLIGHT';
    case 'WAX_SEAL':
    case 'ENVELOPE':
      return 'WAX_ENVELOPE_GLOW';
    default:
      return raw || 'CANDLE_LIGHT_UP';
  }
}

/* Shared optional Web Audio API microphone blow detector */
function useMicBlow(enabled, onBlowDetected) {
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState('');
  const audioCtxRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const lastTriggerRef = useRef(0);

  const stop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicActive(false);
    setMicLevel(0);
  };

  useEffect(() => stop, []);

  const toggle = async () => {
    if (micActive) {
      stop();
      return;
    }
    if (!enabled) return;
    setMicError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        // Blowing produces strong low-mid rush energy
        let sum = 0;
        const bins = Math.min(28, data.length);
        for (let i = 0; i < bins; i++) sum += data[i];
        const avg = sum / bins / 255;
        setMicLevel(Math.min(1, avg * 1.8));
        if (avg > 0.36 && Date.now() - lastTriggerRef.current > 420) {
          lastTriggerRef.current = Date.now();
          onBlowDetected();
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setMicError('Mic blocked — tap the candles directly instead.');
    }
  };

  return { micActive, micLevel, micError, toggle, stop };
}

/* 1. CANDLE LIGHT-UP (Room starts pitch black; lighting each candle progressively illuminates the page!) */
function CandleLightUpRitual({ accent, onComplete }) {
  const [lit, setLit] = useState([false, false, false, false, false]);
  const [blowingOut, setBlowingOut] = useState(false);
  const litCount = lit.filter(Boolean).length;
  const lightPct = litCount / lit.length;
  const allLit = litCount === lit.length;

  const blowAll = () => {
    if (!allLit || blowingOut) return;
    setBlowingOut(true);
    setLit([false, false, false, false, false]);
    playPopSound();
    onComplete();
  };

  const { micActive, micLevel, micError, toggle: toggleMic, stop: stopMic } = useMicBlow(allLit, () => {
    stopMic();
    blowAll();
  });

  const handleCandleTap = (idx) => {
    if (blowingOut) return;
    if (!lit[idx]) {
      playSparkleChime(idx);
      const next = [...lit];
      next[idx] = true;
      setLit(next);
    } else if (allLit) {
      stopMic();
      blowAll();
    }
  };

  const heights = [62, 78, 92, 74, 58];

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-4 py-8">
      {/* Dynamic Room Darkness → Warm Golden Candlelight Overlay */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background:
            lightPct === 0
              ? 'rgba(4, 3, 10, 0.96)'
              : `radial-gradient(circle at 50% 56%, rgba(251, 191, 36, ${0.14 + lightPct * 0.32}) 0%, rgba(180, 83, 9, ${lightPct * 0.22}) ${22 + lightPct * 28}%, rgba(4, 3, 10, ${Math.max(0.08, 0.95 - lightPct * 0.85)}) ${52 + lightPct * 40}%)`,
        }}
      />

      <div className="relative z-10 flex flex-col items-center space-y-6">
        <div className="rounded-full border border-white/15 bg-black/50 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>
          Room Light: {Math.round(lightPct * 100)}% • {litCount}/{lit.length} Candles Lit
        </div>

        <div className="flex items-end gap-4 sm:gap-6 px-4 pt-6">
          {lit.map((isOn, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleCandleTap(idx)}
              className="group relative flex flex-col items-center focus:outline-none cursor-pointer"
            >
              {/* Dynamic candle aura */}
              {isOn && (
                <motion.div
                  animate={{ scale: [1, 1.16, 0.96, 1], opacity: [0.55, 0.8, 0.6, 0.55] }}
                  transition={{ duration: 1.4, repeat: Infinity, delay: idx * 0.12 }}
                  className="pointer-events-none absolute -top-10 h-24 w-24 rounded-full blur-2xl"
                  style={{ background: 'rgba(251, 191, 36, 0.7)' }}
                />
              )}

              <div className="relative mb-1 flex h-10 w-8 items-center justify-center">
                {isOn ? (
                  <motion.div
                    animate={{ scale: [1, 1.16, 0.94, 1], rotate: [-4, 4, -2, 0] }}
                    transition={{ duration: 0.75, repeat: Infinity, delay: idx * 0.1 }}
                  >
                    <Flame className="h-9 w-9 fill-amber-300 text-amber-400 drop-shadow-[0_0_20px_rgba(251,191,36,1)]" />
                  </motion.div>
                ) : (
                  <div className="flex flex-col items-center">
                    <span className="h-3 w-0.5 rounded bg-slate-500 group-hover:bg-amber-300 transition" />
                    {!allLit && !blowingOut && (
                      <span className="absolute -top-3 text-[10px] font-bold text-amber-300/80 opacity-0 group-hover:opacity-100 transition">
                        Tap
                      </span>
                    )}
                    {blowingOut && (
                      <motion.span
                        initial={{ opacity: 0.9, y: 0 }}
                        animate={{ opacity: 0, y: -28 }}
                        transition={{ duration: 0.8 }}
                        className="absolute -top-3 text-sm"
                      >
                        💨
                      </motion.span>
                    )}
                  </div>
                )}
              </div>
              <div
                className="w-5 sm:w-6 rounded-t-md border border-white/25 shadow-inner transition-all duration-500"
                style={{
                  height: heights[idx],
                  background: isOn
                    ? 'linear-gradient(to bottom, #fef3c7, #fde68a 35%, #d97706)'
                    : 'linear-gradient(to bottom, #64748b, #334155)',
                  boxShadow: isOn ? '0 0 24px rgba(251,191,36,0.45)' : 'none',
                }}
              />
              <div className="h-2 w-8 rounded-full bg-amber-900/60 border border-white/10" />
            </button>
          ))}
        </div>

        {/* Light meter progress bar */}
        <div className="h-1.5 w-52 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.round(lightPct * 100)}%`,
              background: 'linear-gradient(90deg, #f59e0b, #fef08a)',
              boxShadow: '0 0 12px #fbbf24',
            }}
          />
        </div>

        {!allLit ? (
          <p className="rounded-full bg-black/50 px-4 py-1.5 text-xs font-medium text-amber-100 backdrop-blur-md">
            Tap each candle to light up the room ({lit.length - litCount} left)
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => { stopMic(); blowAll(); }}
              className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-[0_0_25px_rgba(251,191,36,0.6)] hover:scale-105 transition"
            >
              <Wind className="h-4 w-4" /> Blow Out &amp; Reveal
            </button>
            <button
              type="button"
              onClick={toggleMic}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-black/75 transition"
            >
              {micActive ? <Mic className="h-3.5 w-3.5 text-emerald-400 animate-pulse" /> : <MicOff className="h-3.5 w-3.5" />}
              {micActive ? `Blow into Mic (${Math.round(micLevel * 100)}%)` : 'Use Mic to Blow'}
            </button>
          </div>
        )}
        {micError && <p className="text-[11px] text-amber-200">{micError}</p>}
      </div>
    </div>
  );
}

/* 2. SUNRISE DAWN (Drag/slide the sun upward: midnight -> plum -> rose -> golden morning!) */
function SunriseDawnRitual({ accent, recipientName, onComplete }) {
  const [rise, setRise] = useState(0); // 0..100
  const doneRef = useRef(false);

  const handleRise = (val) => {
    const next = Math.max(0, Math.min(100, Number(val)));
    setRise(next);
    if (next >= 92 && !doneRef.current) {
      doneRef.current = true;
      playSparkleChime(2);
      onComplete();
    }
  };

  const p = rise / 100;
  const skyBg =
    p < 0.35
      ? `linear-gradient(to top, rgba(124,45,18,${0.4 + p * 1.4}) 0%, rgba(49,46,129,${0.95 - p * 0.4}) 48%, rgba(2,6,23,${0.98 - p * 0.25}) 100%)`
      : `linear-gradient(to top, rgba(253,224,71,${0.25 + p * 0.55}) 0%, rgba(251,146,60,${0.75 - (p - 0.35) * 0.35}) 34%, rgba(244,114,182,${Math.max(0.15, 0.65 - (p - 0.35) * 0.5)}) 64%, rgba(56,189,248,${(p - 0.35) * 0.85}) 100%)`;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-4 py-8">
      <div className="pointer-events-none absolute inset-0 transition-all duration-150" style={{ background: skyBg }} />

      {/* Fading Night Stars */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{ opacity: Math.max(0, 1 - p * 1.6) }}
      >
        {[[14, 16], [28, 28], [46, 12], [68, 22], [82, 14], [90, 32], [20, 42], [76, 38]].map(([x, y], i) => (
          <span
            key={i}
            className="absolute h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_#fff]"
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        ))}
      </div>

      {/* Rising Sun Orb & Rotating Rays */}
      <div
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 transition-all duration-150"
        style={{ bottom: `${16 + p * 46}%` }}
      >
        <div
          className="relative flex items-center justify-center rounded-full"
          style={{
            width: 88 + p * 38,
            height: 88 + p * 38,
            background: 'radial-gradient(circle, #fffef0 0%, #fde047 45%, #fb923c 82%, transparent 100%)',
            boxShadow: `0 0 ${45 + p * 95}px rgba(253, 224, 71, ${0.45 + p * 0.5})`,
          }}
        />
      </div>

      {/* Horizon Mountain Ridge Silhouette */}
      <svg
        viewBox="0 0 800 180"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 sm:h-36 w-full"
      >
        <path
          d="M0,180 L0,110 Q140,40 280,108 Q420,25 580,96 Q700,45 800,104 L800,180 Z"
          fill={`rgba(15, 23, 42, ${Math.max(0.35, 0.92 - p * 0.45)})`}
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center space-y-5 mt-auto mb-6">
        <div className="rounded-full border border-white/20 bg-black/40 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-100 backdrop-blur-md">
          {p < 0.25 ? 'Midnight Sky' : p < 0.6 ? 'First Dawn Light' : p < 0.9 ? 'Golden Sunrise' : 'Morning Has Broken!'} • {rise}%
        </div>

        <div className="w-[min(82vw,19rem)] rounded-2xl border border-white/25 bg-black/45 p-4 backdrop-blur-xl space-y-3 text-center">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-100">
            <span className="inline-flex items-center gap-1.5"><Sun className="h-4 w-4 text-amber-300" /> Slide to Raise the Sun</span>
            <span>{recipientName}</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={rise}
            onChange={(e) => handleRise(e.target.value)}
            className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-amber-400"
          />
          <button
            type="button"
            onClick={() => {
              let v = rise;
              const timer = setInterval(() => {
                v += 5;
                handleRise(v);
                if (v >= 96) clearInterval(timer);
              }, 26);
            }}
            className="w-full rounded-xl py-2 text-xs font-bold text-slate-950 transition hover:opacity-95"
            style={{ background: accent }}
          >
            Auto-Sunrise Reveal →
          </button>
        </div>
      </div>
    </div>
  );
}

/* 3. EDISON BULB PULL-CORD (Pull chain 3 times: Pitch Dark -> 28% Filament -> 65% Warm -> 100% Flood!) */
function BulbGlowRitual({ accent, onComplete }) {
  const [stage, setStage] = useState(0); // 0, 1, 2, 3
  const [swaying, setSwaying] = useState(false);
  const glowRatio = stage === 0 ? 0 : stage === 1 ? 0.28 : stage === 2 ? 0.65 : 1;

  const pullChain = () => {
    setSwaying(true);
    setTimeout(() => setSwaying(false), 600);
    playTapTick();
    if (stage < 2) {
      setStage((s) => s + 1);
    } else if (stage === 2) {
      setStage(3);
      playSparkleChime(2);
      setTimeout(() => onComplete(), 520);
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-4 py-6 overflow-hidden">
      {/* Whole-room tungsten brightness overlay */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-500"
        style={{
          background:
            glowRatio === 0
              ? 'rgba(3, 3, 8, 0.97)'
              : `radial-gradient(circle at 50% 34%, rgba(254, 240, 138, ${glowRatio * 0.6}) 0%, rgba(245, 158, 11, ${glowRatio * 0.34}) ${24 + glowRatio * 30}%, rgba(3, 3, 8, ${Math.max(0.02, 0.96 - glowRatio * 0.94)}) ${50 + glowRatio * 48}%)`,
        }}
      />

      <motion.div
        animate={swaying ? { rotate: [0, 8, -6, 3, 0] } : { rotate: 0 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
        style={{ transformOrigin: 'top center' }}
        className="relative z-10 flex flex-col items-center -mt-12"
      >
        {/* Hanging Cord */}
        <div className="h-24 sm:h-28 w-1 rounded-full bg-slate-700" />
        {/* Brass Socket */}
        <div className="h-7 w-10 rounded-t-md bg-gradient-to-b from-amber-500 to-amber-800 border border-amber-300/40 shadow" />
        {/* Vintage Edison Glass Bulb */}
        <button
          type="button"
          onClick={pullChain}
          aria-label="Pull light bulb cord"
          className="relative flex h-28 w-24 items-center justify-center rounded-full border-2 transition-all duration-500 cursor-pointer focus:outline-none"
          style={{
            borderColor: stage > 0 ? 'rgba(254,240,138,0.85)' : 'rgba(148,163,184,0.35)',
            background:
              stage === 0
                ? 'rgba(30,41,59,0.28)'
                : stage === 1
                ? 'radial-gradient(circle, #fbbf24 0%, rgba(245,158,11,0.35) 55%, rgba(30,41,59,0.2) 100%)'
                : stage === 2
                ? 'radial-gradient(circle, #fef08a 0%, #fbbf24 55%, rgba(245,158,11,0.4) 100%)'
                : 'radial-gradient(circle, #ffffff 0%, #fef08a 58%, #f59e0b 100%)',
            boxShadow:
              stage === 0
                ? 'none'
                : `0 0 ${35 + stage * 45}px rgba(253, 224, 71, ${0.35 + stage * 0.22})`,
          }}
        >
          <Lightbulb
            className={`h-11 w-11 transition-colors duration-300 ${
              stage === 0 ? 'text-slate-600' : stage === 1 ? 'text-amber-300' : 'text-white'
            }`}
          />
        </button>

        {/* Tactile Brass Pull-Chain */}
        <button
          type="button"
          onClick={pullChain}
          className="group flex flex-col items-center cursor-pointer focus:outline-none -mt-1"
        >
          <div className="h-12 w-0.5 bg-amber-300/60 group-hover:bg-amber-200" />
          <motion.div
            whileHover={{ y: 6 }}
            whileTap={{ y: 14 }}
            className="h-5 w-5 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 shadow-lg ring-2 ring-amber-200/40"
          />
        </button>
      </motion.div>

      <div className="relative z-10 mt-6 flex flex-col items-center space-y-2 text-center">
        <p className="rounded-full border border-white/15 bg-black/50 px-4 py-1.5 text-xs font-semibold text-amber-100 backdrop-blur-md">
          {stage === 0
            ? 'Pull the cord (or tap the bulb) to turn on the light · 0/3'
            : stage === 1
            ? 'Warm filament glowing! Pull again for brighter glow · 1/3'
            : stage === 2
            ? 'Almost bright! One more pull to flood the page · 2/3'
            : 'Room illuminated!'}
        </p>
        <div className="flex gap-1.5">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className="h-2 w-8 rounded-full transition-all duration-300"
              style={{
                background: stage >= step ? accent : 'rgba(255,255,255,0.18)',
                boxShadow: stage >= step ? `0 0 10px ${accent}` : 'none',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* 4. BLOW OUT WISH CANDLES (Mic Blow Detection + Wind-Bending Flames + Room Brightness Drop) */
function CandleBlowWishRitual({ accent, onComplete }) {
  const [lit, setLit] = useState([true, true, true, true]);
  const litRatio = lit.filter(Boolean).length / lit.length;

  const extinguishNext = () => {
    setLit((prev) => {
      const idx = prev.findIndex(Boolean);
      if (idx === -1) return prev;
      playTapTick();
      const next = [...prev];
      next[idx] = false;
      if (next.every((c) => !c)) {
        setTimeout(() => onComplete(), 450);
      }
      return next;
    });
  };

  const blowCandle = (idx) => {
    if (!lit[idx]) return;
    playTapTick();
    setLit((prev) => {
      const next = [...prev];
      next[idx] = false;
      if (next.every((c) => !c)) {
        setTimeout(() => onComplete(), 420);
      }
      return next;
    });
  };

  const { micActive, micLevel, micError, toggle: toggleMic } = useMicBlow(litRatio > 0, extinguishNext);

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-4 py-8">
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-500"
        style={{
          background: `radial-gradient(circle at 50% 52%, rgba(251, 191, 36, ${litRatio * 0.34}) 0%, rgba(4, 3, 12, ${0.95 - litRatio * 0.32}) 68%)`,
        }}
      />
      <div className="relative z-10 flex flex-col items-center space-y-5">
        <div className="flex items-end gap-5 sm:gap-7 rounded-3xl border border-white/15 bg-black/45 px-7 py-8 backdrop-blur-xl">
          {lit.map((isOn, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => blowCandle(idx)}
              className="flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div className="relative mb-1 flex h-10 w-8 items-center justify-center">
                {isOn ? (
                  <motion.div
                    animate={{
                      scale: [1, 1.15, 0.94, 1],
                      rotate: micLevel > 0.1 ? 26 * micLevel : [-4, 4, -2, 0],
                    }}
                    transition={{ duration: micLevel > 0.1 ? 0.12 : 0.72, repeat: Infinity }}
                  >
                    <Flame className="h-9 w-9 fill-amber-300 text-amber-400 drop-shadow-[0_0_20px_rgba(251,191,36,0.95)]" />
                  </motion.div>
                ) : (
                  <motion.span
                    initial={{ opacity: 0.95, y: 4 }}
                    animate={{ opacity: 0, y: -26 }}
                    transition={{ duration: 0.8 }}
                    className="text-sm"
                  >
                    💨
                  </motion.span>
                )}
              </div>
              <div className="h-16 w-5 rounded-t-md bg-gradient-to-b from-rose-300 via-amber-200 to-amber-500 border border-white/25" />
            </button>
          ))}
        </div>

        <p className="rounded-full bg-black/50 px-4 py-1.5 text-xs font-medium text-amber-100">
          Make a wish &amp; blow out the candles ({lit.filter(Boolean).length} lit)
        </p>

        <button
          type="button"
          onClick={toggleMic}
          className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/55 px-4 py-2 text-xs font-semibold text-white hover:bg-black/75 transition"
        >
          {micActive ? <Mic className="h-4 w-4 text-emerald-400 animate-pulse" /> : <MicOff className="h-4 w-4" />}
          {micActive ? `Blow into Mic (${Math.round(micLevel * 100)}%)` : 'Enable Mic Blow Sensor'}
        </button>
        {micError && <p className="text-[11px] text-amber-200">{micError}</p>}
        <button
          type="button"
          onClick={() => { setLit([false, false, false, false]); onComplete(); }}
          className="text-[11px] font-semibold underline opacity-75 hover:opacity-100"
          style={{ color: accent }}
        >
          Blow all at once
        </button>
      </div>
    </div>
  );
}

/* 5. FIREWORK IGNITE (Tap 3 glowing rockets; each launches & flashes the dark sky!) */
function FireworkIgniteRitual({ accent, onComplete }) {
  const [launched, setLaunched] = useState([false, false, false]);
  const [flashColor, setFlashColor] = useState('');
  const colors = ['#fbbf24', '#fb7185', '#38bdf8'];

  const launch = (idx) => {
    if (launched[idx]) return;
    playPopSound();
    const next = [...launched];
    next[idx] = true;
    setLaunched(next);
    setFlashColor(colors[idx]);
    confetti({
      particleCount: 55,
      spread: 75,
      origin: { x: 0.28 + idx * 0.22, y: 0.35 },
      colors: [colors[idx], '#ffffff', accent],
    });
    setTimeout(() => setFlashColor(''), 340);
    if (next.every(Boolean)) {
      setTimeout(() => onComplete(), 520);
    }
  };

  const count = launched.filter(Boolean).length;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-4 py-8 overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-300"
        style={{
          background: flashColor
            ? `radial-gradient(circle at 50% 35%, ${flashColor}88 0%, rgba(5,5,18,0.65) 75%)`
            : `rgba(5, 5, 18, ${Math.max(0.18, 0.94 - count * 0.24)})`,
        }}
      />
      <div className="relative z-10 flex flex-col items-center space-y-6">
        <p className="rounded-full border border-white/15 bg-black/50 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>
          Sky Ignited: {count}/3 Shells
        </p>
        <div className="flex items-center gap-6 sm:gap-9">
          {[0, 1, 2].map((idx) => (
            <motion.button
              key={idx}
              type="button"
              onClick={() => launch(idx)}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              animate={launched[idx] ? { y: -90, opacity: 0, scale: 0.5 } : { y: [0, -6, 0] }}
              transition={launched[idx] ? { duration: 0.45 } : { repeat: Infinity, duration: 1.8, delay: idx * 0.2 }}
              className="flex flex-col items-center gap-2 cursor-pointer focus:outline-none"
            >
              <div
                className="flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-2xl"
                style={{
                  borderColor: colors[idx],
                  background: `radial-gradient(circle, ${colors[idx]}55, rgba(0,0,0,0.65))`,
                  boxShadow: `0 0 28px ${colors[idx]}77`,
                }}
              >
                <Sparkles className="h-7 w-7" style={{ color: colors[idx] }} />
              </div>
              <span className="text-[11px] font-semibold text-white">Fuse {idx + 1}</span>
            </motion.button>
          ))}
        </div>
        <p className="text-xs text-slate-200">Tap each glowing fuse to launch fireworks &amp; brighten the sky</p>
      </div>
    </div>
  );
}

/* 6. DIYA AURA (5 Festive Diyas progressively flooding the room with warm saffron gold!) */
function DiyaAuraRitual({ accent, onComplete }) {
  const [lit, setLit] = useState([false, false, false, false, false]);
  const count = lit.filter(Boolean).length;
  const pct = count / lit.length;

  const ignite = (idx) => {
    if (lit[idx]) return;
    playSparkleChime(idx);
    const next = [...lit];
    next[idx] = true;
    setLit(next);
    if (next.every(Boolean)) {
      setTimeout(() => onComplete(), 550);
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-4 py-8">
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-600"
        style={{
          background: `radial-gradient(circle at 50% 56%, rgba(251, 146, 60, ${pct * 0.44}) 0%, rgba(180, 83, 9, ${pct * 0.25}) ${24 + pct * 30}%, rgba(10, 4, 2, ${Math.max(0.08, 0.96 - pct * 0.85)}) ${52 + pct * 44}%)`,
        }}
      />
      <div className="relative z-10 flex flex-col items-center space-y-6">
        <p className="rounded-full border border-amber-300/30 bg-black/50 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200">
          Festival Radiance: {Math.round(pct * 100)}%
        </p>
        <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-6">
          {lit.map((isOn, idx) => (
            <motion.button
              key={idx}
              type="button"
              onClick={() => ignite(idx)}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              className="flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div className="mb-1 flex h-10 w-8 items-center justify-center">
                <Flame
                  className={`h-8 w-8 transition-all duration-300 ${
                    isOn
                      ? 'fill-amber-300 text-amber-400 drop-shadow-[0_0_20px_rgba(251,191,36,1)] scale-110'
                      : 'text-slate-600 opacity-50'
                  }`}
                />
              </div>
              <div
                className="h-6 w-12 rounded-b-full border border-amber-300/40 transition-all duration-500"
                style={{
                  background: isOn ? 'linear-gradient(to bottom, #fbbf24, #b45309)' : '#451a03',
                  boxShadow: isOn ? `0 0 28px ${accent}` : 'none',
                }}
              />
            </motion.button>
          ))}
        </div>
        <p className="text-xs text-amber-100">Tap each diya to spread light across the page ({lit.length - count} left)</p>
      </div>
    </div>
  );
}

/* 7. CONSTELLATION CONNECT (Connect 5 twinkling stars to spark a supernova reveal!) */
function ConstellationConnectRitual({ accent, onComplete }) {
  const pts = [
    { x: 20, y: 66 },
    { x: 35, y: 28 },
    { x: 54, y: 58 },
    { x: 70, y: 24 },
    { x: 82, y: 64 },
  ];
  const [connected, setConnected] = useState(0);
  const pct = connected / pts.length;

  const tapStar = (idx) => {
    if (idx !== connected) return;
    playSparkleChime(idx);
    const next = connected + 1;
    setConnected(next);
    if (next === pts.length) {
      setTimeout(() => onComplete(), 520);
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-4 py-8 overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-500"
        style={{
          background: `radial-gradient(circle at 50% 48%, rgba(99,102,241,${0.12 + pct * 0.42}) 0%, rgba(2,6,23,${Math.max(0.18, 0.96 - pct * 0.72)}) 78%)`,
        }}
      />
      <div className="relative z-10 w-[min(92vw,32rem)] h-64 sm:h-72">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {pts.slice(0, Math.max(0, connected - 1)).map((p, i) => (
            <line
              key={i}
              x1={p.x}
              y1={p.y}
              x2={pts[i + 1].x}
              y2={pts[i + 1].y}
              stroke={accent}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          ))}
        </svg>
        {pts.map((p, i) => {
          const isLit = i < connected;
          const isNext = i === connected;
          return (
            <button
              key={i}
              type="button"
              onClick={() => tapStar(i)}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border transition cursor-pointer ${
                isLit
                  ? 'border-amber-300 bg-amber-400 text-slate-950 scale-110 shadow-[0_0_24px_rgba(251,191,36,0.9)]'
                  : isNext
                  ? 'border-amber-300 bg-amber-400/20 text-amber-200 animate-pulse scale-110'
                  : 'border-white/25 bg-black/40 text-slate-400'
              }`}
            >
              {isLit ? <Star className="h-5 w-5 fill-current" /> : <span className="text-xs font-bold">{i + 1}</span>}
            </button>
          );
        })}
      </div>
      <p className="relative z-10 mt-3 rounded-full bg-black/50 px-4 py-1.5 text-xs font-medium text-indigo-100">
        {connected < pts.length ? `Tap star #${connected + 1} to connect the constellation` : 'Constellation ignited!'}
      </p>
    </div>
  );
}

/* 8. CURTAIN SPOTLIGHT (Velvet theater curtains with cursor-tracking golden spotlight beam!) */
function CurtainSpotlightRitual({ accent, onComplete }) {
  const [opening, setOpening] = useState(false);
  const [spot, setSpot] = useState({ x: 50, y: 45 });

  const openShow = () => {
    if (opening) return;
    setOpening(true);
    playPopSound();
    setTimeout(() => onComplete(), 580);
  };

  return (
    <div
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({
          x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100,
          y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100,
        });
      }}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
    >
      <motion.div
        animate={opening ? { x: '-100%' } : { x: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-y-0 left-0 w-1/2"
        style={{
          background: 'repeating-linear-gradient(90deg, #4c0519 0px, #881337 22px, #4c0519 44px)',
          borderRight: `2px solid ${accent}88`,
        }}
      />
      <motion.div
        animate={opening ? { x: '100%' } : { x: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-y-0 right-0 w-1/2"
        style={{
          background: 'repeating-linear-gradient(90deg, #4c0519 0px, #881337 22px, #4c0519 44px)',
          borderLeft: `2px solid ${accent}88`,
        }}
      />
      {/* Dynamic cursor-tracking golden stage spotlight */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(circle at ${spot.x}% ${spot.y}%, rgba(254,240,138,0.28) 0%, rgba(0,0,0,0.48) 42%, rgba(0,0,0,0.78) 78%)`,
        }}
      />
      <motion.button
        type="button"
        onClick={openShow}
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        animate={opening ? { opacity: 0, scale: 1.3 } : { opacity: 1, scale: 1 }}
        className="relative z-10 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-slate-950 shadow-2xl cursor-pointer"
        style={{ background: accent, boxShadow: `0 0 42px ${accent}88` }}
      >
        <Sparkles className="h-4 w-4" /> Open the Curtains
      </motion.button>
    </div>
  );
}

/* 9. FROST MELT (Swipe/rub frozen icy glass pane to thaw open warm light!) */
function FrostMeltRitual({ accent, recipientName, onComplete }) {
  const canvasRef = useRef(null);
  const [meltedPct, setMeltedPct] = useState(0);
  const drawingRef = useRef(false);
  const doneRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#e0f2fe');
    grad.addColorStop(0.5, '#bae6fd');
    grad.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle icy frost sparkles
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 65; i++) {
      ctx.beginPath();
      ctx.arc((i * 53) % canvas.width, (i * 29) % canvas.height, 1.5 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#0c4a6e';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RUB TO MELT THE FROST', canvas.width / 2, canvas.height / 2 - 6);
    ctx.font = '12px sans-serif';
    ctx.fillText(`Warm surprise for ${recipientName}`, canvas.width / 2, canvas.height / 2 + 16);
  }, [recipientName]);

  const meltAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas || doneRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'destination-out';
    const rg = ctx.createRadialGradient(x, y, 4, x, y, 30);
    rg.addColorStop(0, 'rgba(0,0,0,1)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.fill();

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const total = img.length / 4;
    for (let i = 3; i < img.length; i += 16) {
      if (img[i] < 128) cleared++;
    }
    const pct = Math.min(100, Math.round((cleared / (total / 4)) * 100));
    setMeltedPct(pct);
    if (pct >= 34 && !doneRef.current) {
      doneRef.current = true;
      onComplete();
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center space-y-4 px-4 py-8 bg-slate-950/70 backdrop-blur-sm">
      <div className="relative h-44 w-[min(85vw,21rem)] overflow-hidden rounded-3xl border border-sky-200/45 shadow-2xl">
        <div
          className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
          style={{ background: `radial-gradient(circle, ${accent}55, #0f172a)` }}
        >
          <Sparkles className="h-8 w-8 animate-pulse" style={{ color: accent }} />
          <p className="mt-2 text-sm font-bold text-white">Warming Your Surprise...</p>
        </div>
        <canvas
          ref={canvasRef}
          width={336}
          height={176}
          onMouseDown={() => { drawingRef.current = true; playTapTick(); }}
          onMouseUp={() => { drawingRef.current = false; }}
          onMouseLeave={() => { drawingRef.current = false; }}
          onMouseMove={(e) => { if (drawingRef.current) meltAt(e.clientX, e.clientY); }}
          onTouchStart={(e) => { drawingRef.current = true; playTapTick(); meltAt(e.touches[0].clientX, e.touches[0].clientY); }}
          onTouchMove={(e) => { meltAt(e.touches[0].clientX, e.touches[0].clientY); }}
          className="relative z-10 h-full w-full cursor-pointer touch-none"
        />
      </div>
      <div className="flex items-center gap-3 text-xs text-sky-100">
        <span className="inline-flex items-center gap-1"><Snowflake className="h-3.5 w-3.5" /> Melted: {meltedPct}%</span>
        <button
          type="button"
          onClick={() => {
            if (!doneRef.current) {
              doneRef.current = true;
              onComplete();
            }
          }}
          className="rounded-full bg-amber-400 px-3.5 py-1.5 text-[11px] font-bold text-slate-950"
        >
          Melt All Now
        </button>
      </div>
    </div>
  );
}

/* Main Export */
export default function SurpriseReveal({
  revealType = 'CANDLE_LIGHT_UP',
  recipientName = 'You',
  senderName = 'Someone Special',
  accent = '#e5b84b',
  onReveal,
}) {
  const [opening, setOpening] = useState(false);
  const mode = resolveRitualType(revealType);

  const triggerReveal = () => {
    if (opening) return;
    setOpening(true);
    playPopSound();
    playSparkleChime(1);
    confetti({
      particleCount: 110,
      spread: 88,
      origin: { y: 0.58 },
      colors: [accent, '#fb7185', '#ffffff', '#818cf8', '#34d399'],
    });
    setTimeout(() => {
      onReveal();
    }, 560);
  };

  const initial = (senderName || recipientName || 'W').charAt(0).toUpperCase();

  if (mode === 'CANDLE_LIGHT_UP') {
    return <CandleLightUpRitual accent={accent} onComplete={triggerReveal} />;
  }
  if (mode === 'SUNRISE_DAWN') {
    return <SunriseDawnRitual accent={accent} recipientName={recipientName} onComplete={triggerReveal} />;
  }
  if (mode === 'BULB_GLOW') {
    return <BulbGlowRitual accent={accent} onComplete={triggerReveal} />;
  }
  if (mode === 'CANDLE_BLOW_WISH') {
    return <CandleBlowWishRitual accent={accent} onComplete={triggerReveal} />;
  }
  if (mode === 'FIREWORK_IGNITE') {
    return <FireworkIgniteRitual accent={accent} onComplete={triggerReveal} />;
  }
  if (mode === 'DIYA_AURA') {
    return <DiyaAuraRitual accent={accent} onComplete={triggerReveal} />;
  }
  if (mode === 'CONSTELLATION_CONNECT') {
    return <ConstellationConnectRitual accent={accent} onComplete={triggerReveal} />;
  }
  if (mode === 'CURTAIN_SPOTLIGHT') {
    return <CurtainSpotlightRitual accent={accent} onComplete={triggerReveal} />;
  }
  if (mode === 'FROST_MELT') {
    return <FrostMeltRitual accent={accent} recipientName={recipientName} onComplete={triggerReveal} />;
  }

  /* Upgraded spotlight presentation for WAX_ENVELOPE_GLOW, HEART_LOCK & GIFT_BOX */
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center px-6 py-8 text-center"
      style={{
        background: `radial-gradient(circle at 50% 50%, ${accent}${opening ? '66' : '22'} 0%, rgba(5,5,14,0.88) 72%)`,
        transition: 'background 450ms ease',
      }}
    >
      <p
        className="rounded-full border border-white/15 bg-black/50 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.22em]"
        style={{ color: accent }}
      >
        A Personalised Surprise For {recipientName}
      </p>

      <motion.button
        type="button"
        onClick={triggerReveal}
        whileHover={{ scale: 1.09, y: -4 }}
        whileTap={{ scale: 0.9 }}
        animate={opening ? { scale: 1.4, opacity: 0 } : { y: [0, -8, 0] }}
        transition={
          opening
            ? { duration: 0.45 }
            : { y: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' } }
        }
        className="mt-8 flex h-40 w-40 flex-col items-center justify-center rounded-full border-2 bg-black/55 backdrop-blur-xl cursor-pointer shadow-2xl"
        style={{ borderColor: accent, boxShadow: `0 0 60px ${accent}55` }}
      >
        {mode === 'WAX_ENVELOPE_GLOW' ? (
          <>
            <span className="font-serif text-4xl font-bold" style={{ color: accent }}>{initial}</span>
            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-amber-100">
              <Stamp className="h-3 w-3" /> Break Seal
            </span>
          </>
        ) : mode === 'HEART_LOCK' ? (
          <>
            {opening ? <Unlock className="h-14 w-14 text-rose-400" /> : <Lock className="h-14 w-14 text-rose-400" />}
            <span className="mt-2 text-xs font-semibold text-white">Unlock Heart</span>
          </>
        ) : (
          <>
            <Gift className="h-14 w-14" style={{ color: accent }} />
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-white">
              <Mail className="h-3.5 w-3.5" style={{ color: accent }} /> Open Surprise
            </span>
          </>
        )}
      </motion.button>
    </div>
  );
}
