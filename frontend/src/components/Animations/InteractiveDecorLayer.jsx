import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles } from 'lucide-react';
import { playPopSound, playSparkleChime } from '../../utils/soundEffects';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const BALLOON_SLOTS = [
  { id: 'b1', side: 'left', left: '3%', top: '24%', delay: 0 },
  { id: 'b2', side: 'left', left: '6%', top: '54%', delay: 0.7 },
  { id: 'b3', side: 'left', left: '2.5%', top: '78%', delay: 1.2 },
  { id: 'b4', side: 'right', right: '3%', top: '22%', delay: 0.4 },
  { id: 'b5', side: 'right', right: '6%', top: '52%', delay: 1.0 },
  { id: 'b6', side: 'right', right: '2.5%', top: '76%', delay: 0.2 },
];

function PoppableBalloon({ slot, color, onPop }) {
  const [popped, setPopped] = useState(false);

  useEffect(() => {
    if (!popped) return;
    const t = setTimeout(() => setPopped(false), 3800);
    return () => clearTimeout(t);
  }, [popped]);

  const handlePop = (e) => {
    e.stopPropagation();
    if (popped) return;
    setPopped(true);
    playPopSound();
    const rect = e.currentTarget.getBoundingClientRect();
    const originX = (rect.left + rect.width / 2) / window.innerWidth;
    const originY = (rect.top + rect.height / 2) / window.innerHeight;
    confetti({
      particleCount: 42,
      spread: 70,
      startVelocity: 28,
      origin: { x: originX, y: originY },
      colors: [color, '#ffffff', '#fde047', '#fb7185'],
    });
    onPop?.();
  };

  return (
    <div
      className="pointer-events-auto absolute z-20"
      style={{ left: slot.left, right: slot.right, top: slot.top }}
    >
      <AnimatePresence mode="wait">
        {!popped ? (
          <motion.button
            key="balloon"
            type="button"
            onClick={handlePop}
            title="Tap to pop balloon!"
            initial={{ scale: 0, opacity: 0 }}
            animate={{
              scale: 1,
              opacity: 0.92,
              y: [0, -14, 0],
              rotate: [-3, 3, -3],
            }}
            exit={{ scale: 1.55, opacity: 0, transition: { duration: 0.16 } }}
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.84 }}
            transition={{
              y: { duration: 3.4 + slot.delay, repeat: Infinity, ease: 'easeInOut' },
              rotate: { duration: 4.1 + slot.delay, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="group cursor-pointer focus:outline-none select-none"
          >
            <svg width="42" height="62" viewBox="0 0 42 62" fill="none" className="drop-shadow-lg">
              <defs>
                <radialGradient id={`bal-${slot.id}`} cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                  <stop offset="35%" stopColor={color} stopOpacity="0.95" />
                  <stop offset="100%" stopColor={color} stopOpacity="0.72" />
                </radialGradient>
              </defs>
              <ellipse cx="21" cy="22" rx="16" ry="20" fill={`url(#bal-${slot.id})`} />
              <polygon points="21,41 18,46 24,46" fill={color} />
              <path d="M21 46 Q24 53 19 61" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" fill="none" />
            </svg>
          </motion.button>
        ) : (
          <motion.span
            key="pop-text"
            initial={{ scale: 0.6, opacity: 1, y: 0 }}
            animate={{ scale: 1.2, opacity: 0, y: -22 }}
            transition={{ duration: 0.7 }}
            className="inline-block rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white whitespace-nowrap"
          >
            Pop! ✨
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

function InteractiveHeart({ slot, color, onPop }) {
  const [burst, setBurst] = useState(false);

  useEffect(() => {
    if (!burst) return;
    const t = setTimeout(() => setBurst(false), 3200);
    return () => clearTimeout(t);
  }, [burst]);

  const handleTap = (e) => {
    e.stopPropagation();
    if (burst) return;
    setBurst(true);
    playSparkleChime(1);
    const rect = e.currentTarget.getBoundingClientRect();
    confetti({
      particleCount: 28,
      spread: 55,
      origin: {
        x: (rect.left + rect.width / 2) / window.innerWidth,
        y: (rect.top + rect.height / 2) / window.innerHeight,
      },
      colors: [color, '#fb7185', '#fde047'],
    });
    onPop?.();
  };

  return (
    <div
      className="pointer-events-auto absolute z-20"
      style={{ left: slot.left, right: slot.right, top: slot.top }}
    >
      <AnimatePresence mode="wait">
        {!burst ? (
          <motion.button
            key="heart"
            type="button"
            onClick={handleTap}
            title="Tap heart!"
            aria-label="Tap floating heart"
            initial={{ scale: 0, opacity: 0 }}
            animate={{
              scale: [1, 1.08, 1],
              opacity: 0.9,
              y: [0, -10, 0],
            }}
            exit={{ scale: 1.6, opacity: 0, transition: { duration: 0.18 } }}
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.85 }}
            transition={{ duration: 3 + slot.delay, repeat: Infinity, ease: 'easeInOut' }}
            className="cursor-pointer focus:outline-none select-none"
          >
            <svg width="34" height="34" viewBox="0 0 36 36" fill="none" className="drop-shadow-[0_0_12px_rgba(244,63,94,0.6)]">
              <path
                d="M18 31 C8 23 3 16.5 3 11 C3 6.5 6.8 3.5 11 3.5 C14.1 3.5 16.5 5.2 18 7.5 C19.5 5.2 21.9 3.5 25 3.5 C29.2 3.5 33 6.5 33 11 C33 16.5 28 23 18 31 Z"
                fill={color}
                fillOpacity="0.88"
                stroke="#ffffff"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
            </svg>
          </motion.button>
        ) : (
          <motion.span
            key="heart-pop"
            initial={{ scale: 0.6, opacity: 1 }}
            animate={{ scale: 1.4, opacity: 0, y: -16 }}
            transition={{ duration: 0.6 }}
            className="text-sm font-bold text-rose-300"
          >
            💖
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

function SwayingOrnament({ side, variant, accent, secondary }) {
  const [impulse, setImpulse] = useState(0);
  const c2 = secondary || accent;

  const triggerSwing = (e) => {
    e.stopPropagation();
    playSparkleChime(side === 'left' ? 0 : 2);
    setImpulse((n) => n + 1);
  };

  return (
    <motion.button
      type="button"
      onClick={triggerSwing}
      onMouseEnter={() => setImpulse((n) => n + 1)}
      title="Tap or hover to sway festive decor!"
      aria-label="Sway festive decor"
      style={{ transformOrigin: 'top center' }}
      animate={{
        rotate: impulse > 0 ? [0, side === 'left' ? 18 : -18, side === 'left' ? -12 : 12, 5, -3, 0] : [side === 'left' ? -3 : 3, side === 'left' ? 4 : -4, side === 'left' ? -3 : 3],
      }}
      transition={
        impulse > 0
          ? { duration: 1.8, ease: 'easeOut' }
          : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
      }
      className={`pointer-events-auto absolute top-0 z-20 cursor-pointer focus:outline-none ${
        side === 'left' ? 'left-3 sm:left-6' : 'right-3 sm:right-6'
      }`}
    >
      {variant === 'lantern' ? (
        <svg width="52" height="118" viewBox="0 0 52 118" fill="none" className="drop-shadow-[0_0_14px_rgba(251,191,36,0.45)]">
          <line x1="26" y1="0" x2="26" y2="34" stroke={accent} strokeWidth="2" />
          <rect x="17" y="34" width="18" height="6" rx="2" fill={c2} />
          <path d="M12 40 Q26 36 40 40 L44 68 Q26 84 8 68 Z" fill={accent} fillOpacity="0.88" stroke="#fef08a" strokeWidth="1.5" />
          <ellipse cx="26" cy="56" rx="7" ry="11" fill="#fef08a" fillOpacity="0.9" />
          <rect x="18" y="76" width="16" height="5" rx="2" fill={c2} />
          <line x1="26" y1="81" x2="26" y2="108" stroke={accent} strokeWidth="2" />
          <circle cx="26" cy="110" r="4" fill={c2} />
        </svg>
      ) : variant === 'garland' ? (
        <svg width="64" height="114" viewBox="0 0 64 114" fill="none" className="drop-shadow-lg">
          <line x1="32" y1="0" x2="32" y2="20" stroke={accent} strokeWidth="2" />
          <circle cx="32" cy="28" r="10" fill={accent} />
          <circle cx="32" cy="50" r="11" fill={c2} />
          <circle cx="32" cy="72" r="9" fill={accent} />
          <path d="M24 84 L40 84 L44 98 L20 98 Z" fill={c2} stroke="#fef08a" strokeWidth="1.2" />
          <circle cx="32" cy="102" r="4" fill={accent} />
        </svg>
      ) : (
        <svg width="56" height="108" viewBox="0 0 56 108" fill="none" className="drop-shadow-lg">
          <line x1="28" y1="0" x2="28" y2="42" stroke={accent} strokeWidth="1.8" />
          <rect x="23" y="40" width="10" height="6" rx="2" fill={c2} />
          <circle cx="28" cy="64" r="19" fill={accent} fillOpacity="0.9" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.5" />
          <path d="M16 58 Q28 50 40 58" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.6" fill="none" />
          <polygon points="28,87 31,94 38,94 32,98 34,105 28,101 22,105 24,98 18,94 25,94" fill={c2} />
        </svg>
      )}
    </motion.button>
  );
}

export default function InteractiveDecorLayer({
  cfg,
  fireworksBursts = [],
  onLaunchFirework,
  compact = false,
}) {
  const reducedMotion = useReducedMotion();
  const [poppedCount, setPoppedCount] = useState(0);
  const mode = cfg.interactiveProp || 'balloons';

  if (reducedMotion || mode === 'none') return null;

  const showBalloons = mode === 'balloons' || mode === 'all-festive';
  const showHearts = mode === 'floating-hearts';
  const showSwaying = mode === 'swaying-decor' || mode === 'all-festive';
  const showFireworks = mode === 'fireworks' || mode === 'all-festive';
  const showColorSplash = mode === 'color-splash';
  const showBursts = showFireworks || showColorSplash;

  const decorVariant =
    cfg.motif?.includes('diya') || cfg.motif?.includes('moon') || cfg.motif?.includes('arabesque') || cfg.motif?.includes('key')
      ? 'lantern'
      : cfg.motif?.includes('kolam') ||
        cfg.motif?.includes('mandap') ||
        cfg.motif?.includes('floral') ||
        cfg.motif?.includes('botanical') ||
        cfg.motif?.includes('pookalam') ||
        cfg.motif?.includes('rakhi') ||
        cfg.motif?.includes('sunlit')
      ? 'garland'
      : 'bauble';

  const slots = compact ? BALLOON_SLOTS.slice(0, 4) : BALLOON_SLOTS;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Swaying top-corner perimeter garlands/lanterns (never touching center safe-zone) */}
      {showSwaying && (
        <>
          <SwayingOrnament side="left" variant={decorVariant} accent={cfg.accent} secondary={cfg.secondary} />
          <SwayingOrnament side="right" variant={decorVariant} accent={cfg.accent} secondary={cfg.secondary} />
        </>
      )}

      {/* Poppable Balloons strictly in outer perimeter lanes */}
      {showBalloons &&
        slots.map((slot, idx) => (
          <PoppableBalloon
            key={slot.id}
            slot={slot}
            color={idx % 2 === 0 ? cfg.accent : cfg.secondary || cfg.accent}
            onPop={() => setPoppedCount((c) => c + 1)}
          />
        ))}

      {/* Interactive Floating Hearts */}
      {showHearts &&
        slots.map((slot, idx) => (
          <InteractiveHeart
            key={slot.id}
            slot={slot}
            color={idx % 2 === 0 ? cfg.accent : cfg.secondary || '#fb7185'}
            onPop={() => setPoppedCount((c) => c + 1)}
          />
        ))}

      {/* Interactive Firework / Holi Splash visual rings at tap coordinates */}
      {showBursts &&
        fireworksBursts.map((burst) => {
          const ringColor = burst.color || cfg.accent;
          const ringSize = burst.isSplash || showColorSplash ? 124 : 96;
          return (
            <motion.div
              key={burst.id}
              initial={{ scale: 0.1, opacity: 1 }}
              animate={{ scale: burst.isSplash || showColorSplash ? 2.4 : 2.2, opacity: 0 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: burst.x,
                top: burst.y,
                width: ringSize,
                height: ringSize,
                borderWidth: burst.isSplash || showColorSplash ? 4 : 2,
                borderStyle: 'solid',
                borderColor: ringColor,
                background:
                  burst.isSplash || showColorSplash
                    ? `radial-gradient(circle, ${ringColor}66 0%, ${ringColor}22 50%, transparent 72%)`
                    : undefined,
                boxShadow: `0 0 28px ${ringColor}`,
              }}
            />
          );
        })}

      {/* Subtle Bottom-Left Interactive Status Pill (shown in both full view and Live Stage Preview, outside text safe-zone) */}
      {(poppedCount > 0 || showBursts) && (
        <div
          className={`pointer-events-auto absolute ${
            compact ? 'bottom-2.5 left-3' : 'bottom-3 left-4'
          } z-20 flex items-center gap-2`}
        >
          {poppedCount > 0 && (
            <span className="rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md">
              🎈 {poppedCount} popped
            </span>
          )}
          {showBursts && onLaunchFirework && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onLaunchFirework(e);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-amber-200 backdrop-blur-md hover:bg-black/75"
            >
              <Sparkles className="h-3 w-3" />{' '}
              {showColorSplash ? 'Tap anywhere for Holi color splash!' : 'Tap sky for fireworks'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
