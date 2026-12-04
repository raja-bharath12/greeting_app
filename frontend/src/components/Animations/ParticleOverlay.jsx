import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const SYMBOLS = {
  hearts: '❤',
  flowers: '🌸',
  stars: '✦',
  snow: '❄',
  fireworks: '✨',
  confetti: '◆',
  particles: '●',
  diyas: '🪔',
  golddust: '✧',
  sparkles: '✨',
  leaves: '🍃',
  bubbles: '🫧',
  raindrops: '💧',
  colorsplash: '🎨',
};

export default function ParticleOverlay({
  type = 'particles',
  accent = '#e5b84b',
  secondary = '#f43f5e',
  intensity = 'normal',
  count,
}) {
  const reducedMotion = useReducedMotion();
  const symbol = SYMBOLS[type] || '✦';
  const effectiveCount = count ?? (intensity === 'intense' ? 28 : intensity === 'subtle' ? 10 : 18);
  const floatsUp = type === 'bubbles' || type === 'diyas';

  const items = useMemo(
    () =>
      Array.from({ length: effectiveCount }, (_, idx) => ({
        id: idx,
        left: `${(idx * 37 + 7) % 94 + 2}%`,
        delay: (idx % 7) * 0.55,
        duration: 4.5 + (idx % 5) * 1.25,
        size: 10 + (idx % 4) * 5,
        sway: (idx % 2 === 0 ? 1 : -1) * (10 + (idx % 4) * 8),
        color: idx % 3 === 0 ? secondary || accent : accent,
      })),
    [effectiveCount, accent, secondary]
  );

  if (reducedMotion) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {items.map((item) => (
        <motion.span
          key={item.id}
          initial={{ y: floatsUp ? '105%' : -30, opacity: 0, rotate: 0, x: 0 }}
          animate={{
            y: floatsUp ? ['105%', '-15%'] : ['0%', '105%'],
            x: [0, item.sway, 0],
            opacity: [0, 0.85, 0.85, 0],
            rotate: type === 'hearts' || type === 'diyas' ? [0, 10, -10, 0] : [0, 180, 360],
          }}
          transition={{
            duration: item.duration,
            delay: item.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="absolute top-0 select-none"
          style={{
            left: item.left,
            fontSize: `${item.size}px`,
            color: type === 'flowers' ? '#f9a8d4' : type === 'hearts' ? '#fb7185' : item.color,
            textShadow: `0 0 12px ${item.color}66`,
          }}
        >
          {symbol}
        </motion.span>
      ))}
    </div>
  );
}
