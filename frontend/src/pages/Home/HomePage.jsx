import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  Sparkles, ArrowRight, Gift, Wand2, Share2, Play, Check, Star, ChevronDown
} from 'lucide-react';
import OccasionCard from '../../components/OccasionCard/OccasionCard';
import ThemeCard from '../../components/ThemeCard/ThemeCard';
import GreetingExperiencePlayer from '../../components/Animations/GreetingExperiencePlayer';
import {
  AmbientScrollBackdrop,
  ScrollChapterPill,
  ScrollParallaxStage,
  ScrollProgressBar,
  SectionRevealHeading,
  StepConnectorBeam,
} from '../../components/Animations/ScrollMotion';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useIsMobile } from '../../hooks/useIsMobile';
import { wishoraApi } from '../../services/api';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';

const ThreeBackdrop = lazy(() => import('../../components/Animations/ThreeBackdrop'));

const HOME_SECTIONS = [
  { id: 'hero', label: 'Top' },
  { id: 'occasions', label: 'Occasions' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'themes', label: 'Theme Studio' },
  { id: 'demo', label: 'Live Demo' },
  { id: 'testimonials', label: 'Reviews' },
  { id: 'free-access', label: 'Free Access' },
  { id: 'faq', label: 'FAQ' },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Choose Occasion & Emotion', desc: 'Pick Birthday, Anniversary, Diwali, Pongal, Wedding, or any celebration—then tell us how you want them to feel.' },
  { step: '02', title: 'Personalise with AI & Photos', desc: 'Generate heartfelt wishes in English, Tamil, Hindi, Malayalam, or Telugu, upload memory photos, and add music or voice.' },
  { step: '03', title: 'Share a Magical Link', desc: 'Get a unique URL & QR code ready for WhatsApp. Your recipient unwraps the surprise instantly—no sign-up needed.' },
];

const TESTIMONIALS = [
  { name: 'Priya Nair', role: 'Kochi', quote: 'Created an interactive Malayalam + English birthday surprise for my sister with our childhood photos. She cried happy tears!' },
  { name: 'Karthik Rajan', role: 'Chennai', quote: 'Sent Pongal greetings to our entire family in Tamil with traditional Kolam animations and music. Everyone on WhatsApp loved it.' },
  { name: 'Ananya & Rohan', role: 'Mumbai', quote: 'Our digital wedding invitation felt like a mini-movie. The wax-seal envelope reveal and QR code worked seamlessly on mobile.' },
];

const FAQS = [
  { q: 'Does the recipient need an account to open my greeting?', a: 'Never. Anyone with your unique Wishora link (e.g., /g/8xK92LmP) can experience the full animation, photos, and music immediately on mobile or desktop.' },
  { q: 'Which languages are supported?', a: 'Wishora supports English, Tamil, Hindi, Malayalam, and Telugu for both AI message generation and regional typography.' },
  { q: 'Can I password-protect or schedule a greeting?', a: 'Yes! Before publishing, you can add a private passcode, set an expiration date, or schedule the exact date and time it unlocks.' },
];

const FREE_FEATURES = [
  'All 24 occasions & 75+ themes',
  '15 interactive 3D atmospheres',
  'Up to 10 curated photo memories',
  '6 photo arrangement layouts & motions',
  'AI message writer & regional fonts',
  'Instant WhatsApp, QR & secret-note links',
];

function CardSkeletonGrid() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {[...Array(6)].map((_, idx) => (
        <div
          key={idx}
          className="h-72 animate-pulse rounded-2xl border border-slate-200/70 bg-white/50 dark:border-white/10 dark:bg-white/[0.04]"
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  const [occasions, setOccasions] = useState([]);
  const [themes, setThemes] = useState([]);
  const [loadingOccasions, setLoadingOccasions] = useState(true);
  const [loadingThemes, setLoadingThemes] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const { updateDraft } = useGreetingDraft();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const isMobile = useIsMobile();

  const heroRef = useRef(null);
  const heroScrollRef = useRef(0);
  const howItWorksRef = useRef(null);

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  useMotionValueEvent(heroScrollProgress, 'change', (latest) => {
    heroScrollRef.current = latest;
  });

  const heroBadgeY = useTransform(heroScrollProgress, [0, 1], [0, -32]);
  const heroTitleY = useTransform(heroScrollProgress, [0, 1], [0, -64]);
  const heroTitleScale = useTransform(heroScrollProgress, [0, 1], [1, 0.93]);
  const heroDescY = useTransform(heroScrollProgress, [0, 1], [0, -86]);
  const heroCtaY = useTransform(heroScrollProgress, [0, 1], [0, -48]);
  const heroContentOpacity = useTransform(heroScrollProgress, [0, 0.75, 1], [1, 0.35, 0]);
  const heroHaloScale = useTransform(heroScrollProgress, [0, 1], [1, 1.38]);
  const heroHaloY = useTransform(heroScrollProgress, [0, 1], [0, 90]);
  const scrollCueOpacity = useTransform(heroScrollProgress, [0, 0.18], [1, 0]);

  useEffect(() => {
    wishoraApi
      .getOccasions()
      .then((list) => setOccasions(list.slice(0, 6)))
      .catch(() => {})
      .finally(() => setLoadingOccasions(false));
    wishoraApi
      .getThemes()
      .then((list) => setThemes(list.slice(0, 6)))
      .catch(() => {})
      .finally(() => setLoadingThemes(false));
  }, []);

  const handleSelectOccasion = (occ) => {
    updateDraft({ occasionId: occ.id, occasionSlug: occ.slug, occasionName: occ.name });
    navigate(`/themes?occasionId=${occ.id}`);
  };

  const handleSelectTheme = (theme) => {
    updateDraft({
      occasionId: theme.occasionId,
      occasionSlug: theme.occasionSlug || '',
      occasionName: theme.occasionName,
      themeId: theme.id,
      themeName: theme.name,
      themeConfigJson: theme.configJson,
      customThemeConfigJson: '',
      experienceType: theme.experienceType,
    }, { step: 1, unlockStep: 2 });
    navigate(isMobile ? '/customize?step=2' : '/customize');
  };

  const scrollToOccasions = () => {
    document.getElementById('occasions')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const sampleDemoGreeting = {
    recipientName: 'Rahul',
    senderName: 'Aarav',
    relationship: 'Best Friend',
    occasionName: 'Birthday',
    themeName: 'Royal Gold',
    experienceType: 'INTERACTIVE',
    surpriseRevealType: 'GIFT_BOX',
    themeConfigJson:
      '{"bg":"#0f0c14","bgGradient":"radial-gradient(circle at 20% 20%, #2d1b4e 0%, #0f0c14 60%, #1a1205 100%)","accent":"#d4af37","secondary":"#f59e0b","particle":"confetti","scene3d":"aurora","motif":"cake-sparkle","pattern":"bokeh","cardStyle":"royal-frame","layout":"centered","font":"Playfair Display"}',
    message:
      'Happy Birthday, Rahul! From late-night chai runs to chasing our biggest dreams, every chapter is brighter with you around.',
    secretMessage: 'Check your inbox tonight — your concert tickets are waiting!',
    stickersJson: '["Birthday Legend","Day One Crew"]',
    media: [],
  };

  return (
    <>
      <ScrollProgressBar />
      <AmbientScrollBackdrop />
      <ScrollChapterPill sections={HOME_SECTIONS} />

      <div className="relative space-y-24 pb-24">
        {/* Hero Section */}
      <section
        id="hero"
        ref={heroRef}
        className="relative z-10 flex min-h-[calc(100dvh-4.25rem)] items-center overflow-hidden bg-wishora-ink text-white"
      >
        <Suspense fallback={null}>
          <ThreeBackdrop accentColor="#e5b84b" scrollProgressRef={heroScrollRef} />
        </Suspense>

        <motion.div
          style={reducedMotion ? undefined : { scale: heroHaloScale, y: heroHaloY }}
          className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[min(92vw,700px)] -translate-x-1/2 rounded-full bg-gradient-to-r from-amber-500/20 via-rose-500/20 to-indigo-500/20 blur-3xl will-change-transform"
        />

        <motion.div
          style={reducedMotion ? undefined : { opacity: heroContentOpacity }}
          className="wishora-shell relative z-10 py-14 text-center sm:py-20 lg:py-24"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            style={reducedMotion ? undefined : { y: heroBadgeY }}
            className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-1.5 text-xs font-semibold text-amber-300 backdrop-blur-md"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Interactive Greetings & Cinematic Reels
          </motion.div>

          <motion.h1
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            style={reducedMotion ? undefined : { y: heroTitleY, scale: heroTitleScale }}
            className="mx-auto mt-6 max-w-4xl font-serif text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl will-change-transform"
          >
            Every Emotion Deserves an <span className="gradient-text">Experience.</span>
          </motion.h1>

          <motion.p
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            style={reducedMotion ? undefined : { y: heroDescY }}
            className="mx-auto mt-6 max-w-2xl text-base text-slate-300 sm:text-lg"
          >
            Go beyond static cards. Craft personalised 3D interactive surprises, AI-written messages in
            regional languages, memory timelines, and shareable celebration experiences in minutes.
          </motion.p>

          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            style={reducedMotion ? undefined : { y: heroCtaY }}
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <Link
              to={isMobile ? '/themes' : '/occasions'}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-7 py-3.5 text-sm font-semibold text-white shadow-glow hover:opacity-95 transition"
            >
              Create Your Greeting <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/g/8xK92LmP"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/10 transition"
            >
              <Play className="h-4 w-4 text-amber-300" /> Experience Live Demo
            </Link>
          </motion.div>
        </motion.div>

        {/* Bottom atmospheric dissolve into main page */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent via-wishora-ink/40 to-wishora-cream dark:via-wishora-ink/60 dark:to-wishora-ink"
        />

        {/* Animated scroll cue */}
        <motion.button
          type="button"
          onClick={scrollToOccasions}
          style={reducedMotion ? undefined : { opacity: scrollCueOpacity }}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          aria-label="Scroll down to explore occasions"
          className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5 text-[11px] font-medium tracking-[0.2em] uppercase text-slate-300/80 hover:text-amber-300 transition-colors"
        >
          <span>Scroll to explore</span>
          <span className="flex h-7 w-4 items-start justify-center rounded-full border border-white/25 p-1">
            <motion.span
              animate={reducedMotion ? undefined : { y: [0, 8, 0], opacity: [1, 0.35, 1] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              className="h-1.5 w-1.5 rounded-full bg-amber-300"
            />
          </span>
        </motion.button>
      </section>

      {/* Popular Occasions */}
      <section id="occasions" className="wishora-shell relative z-10 scroll-mt-24">
        <SectionRevealHeading
          eyebrow="Occasions"
          title="Celebrate Every Milestone"
          action={
            <Link
              to="/occasions"
              className="group inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-500/20 transition"
            >
              View all 24 occasions
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          }
        />

        {loadingOccasions ? (
          <CardSkeletonGrid />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {occasions.map((occ, idx) => (
              <motion.div
                key={occ.id}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 34, scale: 0.95 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{
                  duration: 0.5,
                  delay: reducedMotion ? 0 : (idx % 3) * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col"
              >
                <OccasionCard occasion={occ} onSelect={handleSelectOccasion} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="wishora-shell relative z-10 scroll-mt-24">
        <SectionRevealHeading
          eyebrow="How It Works"
          title="From Thought to Unforgettable Surprise"
          align="center"
          className="mb-12"
        />

        <div ref={howItWorksRef} className="relative grid gap-6 md:grid-cols-3">
          <StepConnectorBeam targetRef={howItWorksRef} />

          {HOW_IT_WORKS.map((item, i) => {
            const Icons = [Gift, Wand2, Share2];
            const Icon = Icons[i];
            return (
              <motion.div
                key={item.step}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 38, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{
                  duration: 0.55,
                  delay: reducedMotion ? 0 : i * 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={reducedMotion ? undefined : { y: -6 }}
                className="group glass-panel relative rounded-3xl p-7 transition-colors hover:border-amber-400/45 hover:shadow-glow"
              >
                <div className="flex items-center justify-between">
                  <motion.div
                    initial={reducedMotion ? undefined : { scale: 0.7, rotate: -10 }}
                    whileInView={{ scale: 1, rotate: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 16, delay: reducedMotion ? 0 : i * 0.12 + 0.1 }}
                    className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/20 to-rose-500/20 text-amber-500 dark:text-amber-300 ring-1 ring-amber-400/30 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
                  >
                    <Icon className="h-6 w-6" />
                  </motion.div>
                  <span className="font-display text-4xl font-bold text-slate-300/80 transition-colors group-hover:text-amber-400/50 dark:text-white/15">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 font-serif text-xl font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Featured Themes */}
      <section id="themes" className="wishora-shell relative z-10 scroll-mt-24">
        <SectionRevealHeading
          eyebrow="Theme Studio"
          title="Handcrafted Visual Experiences"
          action={
            <Link
              to="/themes"
              className="group inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-500/20 transition"
            >
              Browse 75+ unique themes
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          }
        />

        {loadingThemes ? (
          <CardSkeletonGrid />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {themes.map((t, idx) => (
              <motion.div
                key={t.id}
                style={{ perspective: 1000 }}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 36, scale: 0.95, rotateX: 8 }}
                whileInView={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{
                  duration: 0.55,
                  delay: reducedMotion ? 0 : (idx % 3) * 0.09,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col"
              >
                <ThemeCard theme={t} onSelect={handleSelectTheme} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Demo */}
      <section id="demo" className="wishora-shell relative z-10 scroll-mt-24">
        <SectionRevealHeading
          eyebrow="Interactive Demo"
          title="Try Unwrapping a Wishora Surprise"
          subtitle="Click the gift box below to experience what your recipient sees when they open your link."
          align="center"
          className="mb-8"
        />

        <ScrollParallaxStage>
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-indigo-500/20 blur-2xl opacity-75"
            />
            <GreetingExperiencePlayer greeting={sampleDemoGreeting} />
          </div>
        </ScrollParallaxStage>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="wishora-shell relative z-10 scroll-mt-24">
        <SectionRevealHeading
          eyebrow="Loved by Creators"
          title="Real Celebrations, Real Tears of Joy"
          align="center"
        />

        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, idx) => (
            <motion.div
              key={t.name}
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 30, x: idx === 0 ? -20 : idx === 2 ? 20 : 0 }
              }
              whileInView={{ opacity: 1, y: 0, x: 0 }}
              viewport={{ once: true, amount: 0.18 }}
              transition={{
                duration: 0.55,
                delay: reducedMotion ? 0 : idx * 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={reducedMotion ? undefined : { y: -5 }}
              className="glass-panel rounded-3xl p-6 transition-colors hover:border-amber-400/40"
            >
              <div className="flex gap-1 text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <motion.span
                    key={i}
                    initial={reducedMotion ? { scale: 1 } : { scale: 0, rotate: -25 }}
                    whileInView={{ scale: 1, rotate: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: reducedMotion ? 0 : idx * 0.1 + i * 0.05, type: 'spring', stiffness: 260, damping: 18 }}
                  >
                    <Star className="h-4 w-4 fill-amber-400" />
                  </motion.span>
                ))}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">&ldquo;{t.quote}&rdquo;</p>
              <p className="mt-4 text-xs font-semibold text-amber-500">{t.name} • {t.role}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 100% Free Full-Access Edition */}
      <section id="free-access" className="wishora-shell relative z-10 scroll-mt-24">
        <ScrollParallaxStage>
          <div className="glass-panel relative overflow-hidden rounded-3xl border border-amber-400/25 bg-gradient-to-br from-amber-400/10 via-transparent to-indigo-500/10 p-8 text-center space-y-6 sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl"
            />

            <div className="relative mx-auto max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">
                100% Free To Start • Zero Paywalls
              </p>
              <h2 className="font-serif text-3xl font-bold sm:text-4xl">
                Every Occasion, Theme & Feature Unlocked For Free
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Craft unlimited interactive greetings, customize 3D atmospheres, arrange up to 10 photographs with scroll motion, and share links instantly—completely free.
              </p>
            </div>

            <div className="relative mx-auto grid max-w-4xl gap-3 text-left text-sm sm:grid-cols-2 lg:grid-cols-3">
              {FREE_FEATURES.map((feature, idx) => (
                <motion.div
                  key={feature}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: reducedMotion ? 0 : idx * 0.05 }}
                  whileHover={reducedMotion ? undefined : { y: -2, scale: 1.02 }}
                  className="flex items-center gap-2 rounded-2xl border border-slate-200/70 bg-white/60 px-4 py-3 transition-colors hover:border-amber-400/45 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                >
                  <Check className="h-4 w-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
                  <span>{feature}</span>
                </motion.div>
              ))}
            </div>

            <div className="relative">
              <Link
                to={isMobile ? '/themes' : '/occasions'}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-8 py-3.5 text-sm font-bold text-white shadow-glow hover:scale-[1.02] hover:opacity-95 transition"
              >
                Start Creating Free <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </ScrollParallaxStage>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative z-10 mx-auto max-w-3xl scroll-mt-24 px-4 sm:px-6 lg:px-8">
        <SectionRevealHeading
          eyebrow="Questions"
          title="Frequently Asked Questions"
          align="center"
          className="mb-8"
        />

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <motion.div
                key={item.q}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.42, delay: reducedMotion ? 0 : idx * 0.07 }}
                className={`glass-panel overflow-hidden rounded-2xl transition-colors ${
                  isOpen ? 'border-amber-400/40' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between p-5 text-left text-sm font-semibold"
                >
                  {item.q}
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-amber-400' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={reducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </section>
      </div>
    </>
  );
}
