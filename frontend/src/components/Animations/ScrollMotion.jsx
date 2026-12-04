import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const AMBIENT_MOTES = [
  { left: '8%', top: '18%', size: 6, color: 'bg-amber-400/50', speed: -140 },
  { left: '16%', top: '62%', size: 8, color: 'bg-rose-400/40', speed: -220 },
  { left: '24%', top: '38%', size: 5, color: 'bg-indigo-400/45', speed: -170 },
  { left: '37%', top: '78%', size: 7, color: 'bg-amber-300/45', speed: -250 },
  { left: '52%', top: '24%', size: 5, color: 'bg-rose-300/40', speed: -120 },
  { left: '66%', top: '54%', size: 9, color: 'bg-amber-400/35', speed: -210 },
  { left: '78%', top: '30%', size: 6, color: 'bg-indigo-400/45', speed: -155 },
  { left: '86%', top: '70%', size: 7, color: 'bg-rose-400/40', speed: -240 },
  { left: '92%', top: '44%', size: 5, color: 'bg-amber-300/50', speed: -185 },
];

/**
 * Sleek luminous scroll progress bar pinned to the top viewport edge.
 */
export function ScrollProgressBar() {
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    restDelta: 0.001,
  });

  if (reducedMotion) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent">
      <motion.div
        style={{ scaleX }}
        className="h-full origin-left bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 shadow-[0_0_14px_rgba(245,158,11,0.7)]"
      />
    </div>
  );
}

function ParallaxMote({ mote, scrollProgress }) {
  const y = useTransform(scrollProgress, [0, 1], [0, mote.speed]);
  const opacity = useTransform(scrollProgress, [0, 0.12, 0.9, 1], [0, 0.9, 0.9, 0.4]);

  return (
    <motion.span
      style={{
        left: mote.left,
        top: mote.top,
        width: mote.size,
        height: mote.size,
        y,
        opacity,
      }}
      className={`absolute rounded-full blur-[1px] will-change-transform ${mote.color}`}
    />
  );
}

/**
 * Full-viewport ambient aurora blobs and parallax light motes that shift as you scroll.
 */
export function AmbientScrollBackdrop() {
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 24,
    restDelta: 0.001,
  });

  const orbOneY = useTransform(smoothProgress, [0, 1], ['-10%', '62%']);
  const orbOneX = useTransform(smoothProgress, [0, 0.5, 1], ['-8%', '18%', '-4%']);
  const orbOneScale = useTransform(smoothProgress, [0, 0.5, 1], [0.9, 1.2, 1]);

  const orbTwoY = useTransform(smoothProgress, [0, 1], ['75%', '-5%']);
  const orbTwoX = useTransform(smoothProgress, [0, 0.5, 1], ['14%', '-16%', '8%']);
  const orbTwoRotate = useTransform(smoothProgress, [0, 1], [0, 95]);

  const ribbonOpacity = useTransform(smoothProgress, [0, 0.18, 0.55, 0.9, 1], [0.1, 0.48, 0.65, 0.48, 0.25]);
  const ribbonRotate = useTransform(smoothProgress, [0, 1], [-12, 18]);

  if (reducedMotion) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-25 dark:opacity-35"
        style={{
          background:
            'radial-gradient(circle at 20% 25%, rgba(229,184,75,0.18), transparent 50%), radial-gradient(circle at 80% 75%, rgba(99,102,241,0.16), transparent 55%)',
        }}
      />
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <motion.div
        style={{ y: orbOneY, x: orbOneX, scale: orbOneScale }}
        className="absolute -left-24 top-12 h-[34rem] w-[34rem] rounded-full bg-gradient-to-br from-amber-400/20 via-rose-500/15 to-transparent blur-3xl will-change-transform dark:from-amber-400/25 dark:via-rose-500/15"
      />
      <motion.div
        style={{ y: orbTwoY, x: orbTwoX, rotate: orbTwoRotate }}
        className="absolute -right-24 top-1/4 h-[38rem] w-[38rem] rounded-full bg-gradient-to-tl from-indigo-500/15 via-fuchsia-500/10 to-amber-300/10 blur-3xl will-change-transform dark:from-indigo-500/25 dark:via-fuchsia-500/15"
      />
      <motion.div
        style={{ opacity: ribbonOpacity, rotate: ribbonRotate }}
        className="absolute left-1/2 top-1/2 h-[28rem] w-[72rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-amber-400/10 via-rose-500/15 to-indigo-500/15 blur-[110px] will-change-transform"
      />

      {AMBIENT_MOTES.map((mote, index) => (
        <ParallaxMote key={index} mote={mote} scrollProgress={smoothProgress} />
      ))}
    </div>
  );
}

/**
 * Kinetic section header with staggered entrance and expanding gradient underline.
 */
export function SectionRevealHeading({
  eyebrow,
  title,
  subtitle,
  action = null,
  align = 'left',
  className = '',
}) {
  const reducedMotion = useReducedMotion();
  const centered = align === 'center';

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`${
        centered
          ? 'mx-auto mb-10 max-w-2xl text-center'
          : 'mb-8 flex flex-wrap items-end justify-between gap-4'
      } ${className}`}
    >
      <div className={centered ? 'mx-auto' : ''}>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-500">{eyebrow}</p>
        <h2 className="mt-1.5 font-serif text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
        {subtitle && (
          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{subtitle}</p>
        )}
        <motion.div
          initial={reducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className={`mt-3.5 h-[2px] w-24 rounded-full bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 ${
            centered ? 'mx-auto origin-center' : 'origin-left'
          }`}
        />
      </div>

      {action && (
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, delay: 0.15 }}
        >
          {action}
        </motion.div>
      )}
    </motion.div>
  );
}

/**
 * Scroll-scrubbed 3D perspective stage that rises and straightens into focus as it scrolls into view.
 */
export function ScrollParallaxStage({ children, className = '' }) {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'center center'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 22,
    restDelta: 0.001,
  });

  const y = useTransform(smoothProgress, [0, 1], [52, 0]);
  const scale = useTransform(smoothProgress, [0, 1], [0.93, 1]);
  const rotateX = useTransform(smoothProgress, [0, 1], [6, 0]);
  const opacity = useTransform(smoothProgress, [0, 0.35, 1], [0.45, 0.88, 1]);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={containerRef} style={{ perspective: 1200 }} className={`relative ${className}`}>
      <motion.div style={{ y, scale, rotateX, opacity }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Horizontal glowing journey line synced with scroll progress across the How-It-Works steps.
 */
export function StepConnectorBeam({ targetRef }) {
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 85%', 'center 50%'],
  });
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-[16%] right-[16%] top-14 hidden h-[2px] overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/10 md:block"
    >
      <motion.div
        style={reducedMotion ? undefined : { scaleX }}
        className="h-full w-full origin-left bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 shadow-[0_0_12px_rgba(245,158,11,0.55)]"
      />
    </div>
  );
}

/**
 * Floating bottom-right chapter pill showing active section and scroll progress ring.
 */
export function ScrollChapterPill({ sections }) {
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const [visible, setVisible] = useState(false);
  const [activeId, setActiveId] = useState(sections[0]?.id || '');

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    setVisible(latest > 0.08 && latest < 0.96);
  });

  useEffect(() => {
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter(Boolean);
    if (elements.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visibleEntry?.target?.id) {
          setActiveId(visibleEntry.target.id);
        }
      },
      { rootMargin: '-32% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  const activeSection = sections.find((s) => s.id === activeId) || sections[0];
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = useTransform(scrollYProgress, [0, 1], [circumference, 0]);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.94 }}
          transition={{ duration: 0.25 }}
          aria-label="Page section navigation"
          className="fixed bottom-5 right-5 z-40 hidden items-center gap-3 rounded-full border border-slate-200/80 bg-white/85 px-3.5 py-2 shadow-glass backdrop-blur-xl dark:border-white/15 dark:bg-wishora-ink/85 md:flex"
        >
          <div className="flex items-center gap-1.5">
            {sections.map((section) => {
              const isActive = section.id === activeId;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => scrollToSection(section.id)}
                  title={section.label}
                  aria-label={`Jump to ${section.label}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-5 bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500'
                      : 'w-2 bg-slate-300 hover:bg-amber-400/70 dark:bg-white/25 dark:hover:bg-amber-300/70'
                  }`}
                />
              );
            })}
          </div>

          <span className="h-4 w-px bg-slate-200 dark:bg-white/15" />

          <span className="min-w-[84px] text-xs font-semibold text-slate-700 dark:text-slate-200">
            {activeSection?.label}
          </span>

          <button
            type="button"
            onClick={scrollToTop}
            title="Back to top"
            aria-label="Back to top"
            className="relative flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-amber-400 hover:text-slate-950 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-amber-400 dark:hover:text-slate-950"
          >
            <svg className="absolute inset-0 h-7 w-7 -rotate-90" viewBox="0 0 28 28">
              <circle
                cx="14"
                cy="14"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.16"
                strokeWidth="2"
              />
              {!reducedMotion && (
                <motion.circle
                  cx="14"
                  cy="14"
                  r={radius}
                  fill="none"
                  stroke="url(#wishoraProgressGrad)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  style={{ strokeDashoffset: dashOffset }}
                />
              )}
              <defs>
                <linearGradient id="wishoraProgressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fbbf24" />
                  <stop offset="55%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
            </svg>
            <ArrowUp className="relative h-3.5 w-3.5" />
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
