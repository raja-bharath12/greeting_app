import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ChevronLeft, ChevronRight, Lock, Unlock, Volume2, Square, Sparkles, Heart,
  Download, PartyPopper, Send, BookOpen, Calendar, ShieldCheck, Reply, ArrowDown, Images
} from 'lucide-react';
import ParticleOverlay from './ParticleOverlay';
import PhotoShowcaseGallery from './PhotoShowcaseGallery';

const ThreeBackdrop = lazy(() => import('./ThreeBackdrop'));
import OccasionMotifOverlay from './OccasionMotifOverlay';
import InteractiveDecorLayer from './InteractiveDecorLayer';
import SurpriseReveal from './SurpriseReveal';
import EventRsvpCard from './EventRsvpCard';
import GiftEnvelopeCard from './GiftEnvelopeCard';
import AudioPlayer from '../AudioPlayer/AudioPlayer';
import VideoPlayer from '../VideoPlayer/VideoPlayer';
import DownloadKeepsakeModal from '../GreetingEditor/DownloadKeepsakeModal';
import {
  parseThemeConfig,
  getSafeTextPalette,
  getCollageGridMeta,
  safeParseJsonArray,
  safeParseJsonObject,
  PHOTO_FILTERS,
} from '../../utils/themeUtils';
import { playPopSound, playSparkleChime } from '../../utils/soundEffects';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useStopAudioOnLeave } from '../../hooks/useStopAudioOnLeave';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';
import { resolveMediaUrl, wishoraApi } from '../../services/api';
import { speakWithBrowserVoice } from '../../utils/voiceUtils';

function getMessageCardClasses(cardStyle, lightBg) {
  switch (cardStyle) {
    case 'royal-frame':
      return 'rounded-3xl border-2 backdrop-blur-xl shadow-2xl';
    case 'polaroid':
      return 'rounded-2xl bg-white text-slate-900 border-8 border-white shadow-2xl -rotate-[0.5deg]';
    case 'neon-cyber':
      return 'rounded-3xl border-2 bg-slate-950/85 backdrop-blur-xl text-slate-50';
    case 'editorial':
      return lightBg
        ? 'rounded-2xl border-y-2 border-slate-900/25 backdrop-blur-lg'
        : 'rounded-2xl border-y-2 border-white/25 backdrop-blur-lg';
    case 'parchment':
      return lightBg
        ? 'rounded-2xl border border-amber-900/20 bg-amber-50/95 text-stone-900 shadow-xl'
        : 'rounded-2xl border border-amber-200/25 bg-stone-900/85 text-amber-50 shadow-xl';
    case 'cinema-letterbox':
      return 'rounded-xl border border-white/20 bg-black/75 text-slate-100 backdrop-blur-xl shadow-2xl';
    default:
      return 'rounded-3xl border backdrop-blur-xl shadow-xl';
  }
}

export default function GreetingExperiencePlayer({
  greeting,
  autoStartReveal = false,
  compact = false,
  fullScreen = false,
  allowReactions = true,
  showSafeZoneGuide = false,
  unlockedPassword = '',
  viewerName = '',
  onChangeViewerName = null,
}) {
  const cfg = parseThemeConfig(greeting.themeConfigJson);
  const safePalette = getSafeTextPalette(cfg);
  const { lightBg } = safePalette;
  const reducedMotion = useReducedMotion();
  const { updateDraft } = useGreetingDraft();
  const navigate = useNavigate();

  const [revealed, setRevealed] = useState(
    autoStartReveal || greeting.experienceType === 'CLASSIC'
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [storyTab, setStoryTab] = useState('letter');
  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [reactions, setReactions] = useState(() => greeting.reactions || []);
  const [responderName, setResponderName] = useState(() => viewerName || greeting.recipientName || '');
  const [replyText, setReplyText] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('❤️');
  const [sendingReaction, setSendingReaction] = useState(false);
  const [reactionSentMsg, setReactionSentMsg] = useState('');
  const [fireworksBursts, setFireworksBursts] = useState([]);
  const [downloadOpen, setDownloadOpen] = useState(false);

  // Synced Word-by-Word Karaoke Narration state
  const [karaokePlaying, setKaraokePlaying] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState(-1);
  const [bgSlideIdx, setBgSlideIdx] = useState(0);
  const voiceAudioRef = useRef(null);
  const karaokeTimerRef = useRef(null);
  const bgVideoRef = useRef(null);

  const stageRef = useRef(null);

  // 60fps GPU-accelerated Multi-Layer Parallax MotionValues
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 20, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 20, mass: 0.6 });

  const parallaxDisabled = reducedMotion || cfg.parallaxDepth === 'off';
  const depthScale = cfg.parallaxDepth === 'subtle' ? 0.5 : 1;

  const layerBgX = useTransform(smoothX, (v) => (parallaxDisabled ? 0 : v * -8 * depthScale));
  const layerBgY = useTransform(smoothY, (v) => (parallaxDisabled ? 0 : v * -8 * depthScale));
  const layer3dX = useTransform(smoothX, (v) => (parallaxDisabled ? 0 : v * 14 * depthScale));
  const layer3dY = useTransform(smoothY, (v) => (parallaxDisabled ? 0 : v * 14 * depthScale));
  const layerDecorX = useTransform(smoothX, (v) => (parallaxDisabled ? 0 : v * 22 * depthScale));
  const layerDecorY = useTransform(smoothY, (v) => (parallaxDisabled ? 0 : v * 22 * depthScale));
  const cardTiltY = useTransform(smoothX, [-1, 1], parallaxDisabled ? [0, 0] : [-2.2 * depthScale, 2.2 * depthScale]);
  const cardTiltX = useTransform(smoothY, [-1, 1], parallaxDisabled ? [0, 0] : [2.2 * depthScale, -2.2 * depthScale]);

  useEffect(() => {
    setReactions(greeting.reactions || []);
  }, [greeting.reactions]);

  useEffect(() => {
    if (viewerName) {
      setResponderName(viewerName);
    }
  }, [viewerName]);

  useEffect(() => {
    setRevealed(autoStartReveal || greeting.experienceType === 'CLASSIC');
  }, [autoStartReveal, greeting.experienceType, greeting.surpriseRevealType]);

  const photos = (greeting.media || []).filter((m) => m.mediaType !== 'AUDIO');
  const chapters = safeParseJsonArray(greeting.chaptersJson, []);
  const stickers = safeParseJsonArray(greeting.stickersJson, []);
  const eventConfig = safeParseJsonObject(greeting.eventConfigJson, {});
  const giftConfig = safeParseJsonObject(greeting.giftConfigJson, {});

  const messageText =
    greeting.message ||
    'Wishing you a celebration overflowing with joy, love, and unforgettable memories.';
  const messageWords = useMemo(() => messageText.split(/\s+/).filter(Boolean), [messageText]);

  useEffect(() => {
    if (photos.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((s) => (s + 1) % photos.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [photos.length]);

  const stopNarration = () => {
    if (karaokeTimerRef.current) {
      clearInterval(karaokeTimerRef.current);
      karaokeTimerRef.current = null;
    }
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setKaraokePlaying(false);
    setActiveWordIdx(-1);
  };

  useStopAudioOnLeave(() => {
    stopNarration();
    if (bgVideoRef.current) {
      try {
        bgVideoRef.current.pause();
      } catch {
        // ignore video pause errors
      }
    }
  });

  const resolvedBgPhotos = useMemo(() => {
    const urls =
      Array.isArray(cfg.bgPhotoUrls) && cfg.bgPhotoUrls.length > 0
        ? cfg.bgPhotoUrls
        : cfg.fullPagePhotoUrl
        ? [cfg.fullPagePhotoUrl]
        : [];
    return urls.filter(Boolean);
  }, [cfg.bgPhotoUrls, cfg.fullPagePhotoUrl]);

  useEffect(() => {
    if (cfg.bgMode !== 'photo' || cfg.bgPhotoStyle !== 'slideshow' || resolvedBgPhotos.length <= 1) {
      return undefined;
    }
    const timer = setInterval(() => {
      setBgSlideIdx((i) => (i + 1) % resolvedBgPhotos.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [cfg.bgMode, cfg.bgPhotoStyle, resolvedBgPhotos.length]);

  useEffect(() => {
    const el = bgVideoRef.current;
    if (!el || cfg.bgMode !== 'video') return;
    if (revealed && cfg.fullPageVideoMuted === false) {
      el.muted = false;
      el.play().catch(() => {});
    } else {
      el.muted = true;
    }
  }, [revealed, cfg.bgMode, cfg.fullPageVideoMuted, cfg.fullPageVideoUrl]);

  const speakMessage = () => {
    if (karaokePlaying) {
      stopNarration();
      return;
    }

    const rawAudioSrc =
      greeting.customVoiceUrl ||
      (greeting.voiceAudioUrl && !greeting.voiceAudioUrl.includes('-dev-chime')
        ? greeting.voiceAudioUrl
        : '');
    const audioSrc = resolveMediaUrl(rawAudioSrc);

    if (audioSrc) {
      const audio = new Audio(audioSrc);
      voiceAudioRef.current = audio;
      setKaraokePlaying(true);
      setActiveWordIdx(0);
      audio.ontimeupdate = () => {
        if (!audio.duration || messageWords.length === 0) return;
        const idx = Math.min(
          messageWords.length - 1,
          Math.floor((audio.currentTime / audio.duration) * messageWords.length)
        );
        setActiveWordIdx(idx);
      };
      audio.onended = () => stopNarration();
      audio.play().catch(() => stopNarration());
      return;
    }

    if ('speechSynthesis' in window) {
      setKaraokePlaying(true);
      setActiveWordIdx(0);

      let boundaryTriggered = false;
      let fallbackIdx = 0;
      karaokeTimerRef.current = setInterval(() => {
        if (boundaryTriggered) return;
        fallbackIdx = Math.min(messageWords.length - 1, fallbackIdx + 1);
        setActiveWordIdx(fallbackIdx);
      }, 330);

      speakWithBrowserVoice({
        text: messageText,
        language: greeting.language || 'English',
        voiceId: greeting.voiceId,
        onBoundary: (e) => {
          if (e.name === 'word') {
            boundaryTriggered = true;
            const spokenPrefix = messageText.slice(0, e.charIndex + 1).trim();
            const wordCount = spokenPrefix ? spokenPrefix.split(/\s+/).length - 1 : 0;
            setActiveWordIdx(Math.min(messageWords.length - 1, wordCount));
          }
        },
        onEnd: () => stopNarration(),
        onError: () => stopNarration(),
      });
    }
  };

  const handlePointerMove = (e) => {
    if (parallaxDisabled || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const launchFireworkAt = (e) => {
    const mode = cfg.interactiveProp || 'balloons';
    if (mode !== 'fireworks' && mode !== 'all-festive' && mode !== 'color-splash') return;
    if (e?.target?.closest('button, input, textarea, a, select, canvas, form')) return;
    if (!stageRef.current) return;

    const isColorSplash = mode === 'color-splash';
    const holiColors = ['#ec4899', '#facc15', '#22d3ee', '#a855f7', '#f97316'];
    const burstColor = isColorSplash
      ? holiColors[Math.floor(Math.random() * holiColors.length)]
      : cfg.accent;

    const rect = stageRef.current.getBoundingClientRect();
    const localX = (e.clientX ?? rect.left + rect.width / 2) - rect.left;
    const localY = (e.clientY ?? rect.top + rect.height / 3) - rect.top;
    const burstId = Date.now() + Math.random();

    setFireworksBursts((prev) => [
      ...prev.slice(-6),
      { id: burstId, x: localX, y: localY, color: burstColor, isSplash: isColorSplash },
    ]);
    setTimeout(() => {
      setFireworksBursts((prev) => prev.filter((b) => b.id !== burstId));
    }, 800);

    if (isColorSplash) {
      playPopSound();
    } else {
      playSparkleChime(2);
    }

    confetti({
      particleCount: isColorSplash ? 70 : 55,
      spread: isColorSplash ? 120 : 95,
      startVelocity: isColorSplash ? 36 : 32,
      origin: {
        x: (e.clientX ?? rect.left + rect.width / 2) / window.innerWidth,
        y: (e.clientY ?? rect.top + rect.height / 3) / window.innerHeight,
      },
      colors: isColorSplash ? holiColors : [cfg.accent, cfg.secondary || cfg.accent, '#ffffff', '#fde047'],
    });
  };

  const fireBurst = () => {
    playSparkleChime(1);
    confetti({
      particleCount: 90,
      spread: 85,
      origin: { y: 0.6 },
      colors: [cfg.accent, cfg.secondary || cfg.accent, '#ffffff'],
    });
  };

  const submitReaction = async (emojiToUse) => {
    const emoji = emojiToUse || selectedEmoji;
    if (!greeting.slug) {
      fireBurst();
      setReactions((prev) => [
        { id: Date.now(), emoji, reactorName: greeting.recipientName || 'Preview', replyMessage: replyText.trim() || null },
        ...prev,
      ]);
      setReplyText('');
      setReactionSentMsg('Preview reaction added!');
      setTimeout(() => setReactionSentMsg(''), 2500);
      return;
    }
    setSendingReaction(true);
    try {
      const saved = await wishoraApi.reactToGreeting(greeting.slug, {
        emoji,
        reactorName: responderName.trim() || viewerName || greeting.recipientName || 'Guest',
        replyMessage: replyText.trim() || null,
      });
      setReactions((prev) => [saved, ...prev]);
      setReplyText('');
      setReactionSentMsg(`Sent ${emoji} to ${greeting.senderName}!`);
      fireBurst();
      setTimeout(() => setReactionSentMsg(''), 3000);
    } catch {
      // ignore gracefully
    } finally {
      setSendingReaction(false);
    }
  };

  const startThankYouReply = async () => {
    try {
      const occasions = await wishoraApi.getOccasions();
      const thankYouOcc = occasions.find((o) => o.slug === 'thank-you');
      const occId = thankYouOcc ? thankYouOcc.id : 12;
      const themes = await wishoraApi.getThemes({ occasionId: occId });
      const firstTheme = themes[0];
      updateDraft({
        id: null,
        occasionId: occId,
        occasionSlug: 'thank-you',
        occasionName: thankYouOcc?.name || 'Thank You',
        themeId: firstTheme?.id || 1,
        themeName: firstTheme?.name || 'Botanical Grace',
        themeConfigJson: firstTheme?.configJson || greeting.themeConfigJson,
        customThemeConfigJson: '',
        recipientName: greeting.senderName || '',
        senderName: greeting.recipientName || '',
        relationship: greeting.relationship || 'Friend',
        message: `Thank you so much, ${greeting.senderName || 'my friend'}, for the unforgettable ${greeting.occasionName || ''} surprise! It truly meant the world to me.`,
      });
    } catch {
      updateDraft({
        id: null,
        occasionName: 'Thank You',
        recipientName: greeting.senderName || '',
        senderName: greeting.recipientName || '',
        message: `Thank you so much, ${greeting.senderName || 'my friend'}, for the unforgettable surprise!`,
      });
    }
    navigate('/customize');
  };

  const cardClasses = getMessageCardClasses(cfg.cardStyle, lightBg);
  const isStorybook = !compact && cfg.layout === 'storybook';
  const isMarquee = !compact && cfg.layout === 'marquee';
  const photoLayout = cfg.photoLayout || 'polaroid-scatter';
  const showTopCarousel =
    photos.length > 0 && photoLayout === 'carousel-classic' && (!isStorybook || storyTab === 'photos');
  const isSplit = !compact && cfg.layout === 'split-showcase' && showTopCarousel;

  const cardDynamicStyle = {
    ...(cfg.cardStyle !== 'polaroid' && cfg.cardStyle !== 'parchment' && cfg.cardStyle !== 'cinema-letterbox'
      ? { background: safePalette.safeSurface, borderColor: safePalette.safeBorder }
      : {}),
    ...(cfg.cardStyle === 'royal-frame'
      ? { borderColor: cfg.accent, boxShadow: `0 0 40px ${cfg.accent}28` }
      : cfg.cardStyle === 'neon-cyber'
      ? { borderColor: cfg.accent, boxShadow: `0 0 32px ${cfg.accent}44, inset 0 0 24px ${cfg.secondary || cfg.accent}18` }
      : {}),
  };

  const activePhoto = photos[activeSlide];
  const photoFilterCss =
    PHOTO_FILTERS.find((f) => f.id === activePhoto?.filterPreset)?.css || 'none';
  const photoFrame = activePhoto?.frameStyle || (cfg.cardStyle === 'polaroid' ? 'polaroid' : 'clean');

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={launchFireworkAt}
      className={`relative w-full overflow-hidden ${
        fullScreen
          ? 'min-h-[100dvh] rounded-none border-0'
          : compact
          ? 'min-h-[max(420px,100%)] rounded-3xl border border-white/15 shadow-2xl'
          : 'min-h-[76dvh] rounded-3xl border border-white/15 shadow-2xl'
      }`}
      style={{
        background: cfg.bgGradient || cfg.bg,
        color: safePalette.primaryText,
        fontFamily: cfg.font,
        perspective: 1100,
      }}
    >
      {/* Layer 0: Far Parallax Backdrop Pattern, Photo/Video/Collage Background & Smart Safe-Zone Scrim */}
      <motion.div
        style={{ x: layerBgX, y: layerBgY }}
        className="pointer-events-none absolute -inset-4 will-change-transform"
      >
        {cfg.bgMode === 'video' && cfg.fullPageVideoUrl ? (
          <div className="absolute inset-0 overflow-hidden">
            <video
              ref={bgVideoRef}
              src={resolveMediaUrl(cfg.fullPageVideoUrl)}
              autoPlay
              loop
              playsInline
              muted={cfg.fullPageVideoMuted !== false || !revealed}
              className={`h-full w-full ${
                cfg.fullPageVideoFit === 'contain'
                  ? 'object-contain'
                  : cfg.fullPageVideoFit === 'fill'
                  ? 'object-fill'
                  : 'object-cover'
              }`}
              style={{
                objectPosition: `${cfg.fullPageVideoPosX ?? 50}% ${cfg.fullPageVideoPosY ?? 50}%`,
                transform: `scale(${cfg.fullPageVideoScale ?? 1})`,
                transformOrigin: `${cfg.fullPageVideoPosX ?? 50}% ${cfg.fullPageVideoPosY ?? 50}%`,
              }}
            />
            <div
              className="absolute inset-0"
              style={{ background: `rgba(8, 6, 14, ${cfg.fullPageVideoOverlay ?? 0.45})` }}
            />
          </div>
        ) : cfg.bgMode === 'photo' && resolvedBgPhotos.length > 0 ? (
          cfg.bgPhotoStyle === 'collage' ? (
            (() => {
              const collageMeta = getCollageGridMeta(resolvedBgPhotos.length);
              const filterCss = PHOTO_FILTERS.find((f) => f.id === cfg.fullPagePhotoFilter)?.css || 'none';
              return (
                <div className="absolute inset-0 overflow-hidden">
                  <div className={`grid h-full w-full gap-0.5 auto-rows-fr ${collageMeta.gridClass}`}>
                    {resolvedBgPhotos.slice(0, 10).map((url, idx) => (
                      <div key={idx} className={`relative overflow-hidden ${collageMeta.spanAt(idx)}`}>
                        <img
                          src={resolveMediaUrl(url)}
                          alt={`Collage background ${idx + 1}`}
                          className="h-full w-full object-cover"
                          style={{ filter: filterCss }}
                        />
                      </div>
                    ))}
                  </div>
                  <div
                    className="absolute inset-0"
                    style={{ background: `rgba(8, 6, 14, ${cfg.fullPagePhotoOverlay ?? 0.45})` }}
                  />
                </div>
              );
            })()
          ) : cfg.bgPhotoStyle === 'slideshow' && resolvedBgPhotos.length > 1 ? (
            <div className="absolute inset-0 overflow-hidden">
              <AnimatePresence mode="sync">
                <motion.img
                  key={resolvedBgPhotos[bgSlideIdx % resolvedBgPhotos.length]}
                  src={resolveMediaUrl(resolvedBgPhotos[bgSlideIdx % resolvedBgPhotos.length])}
                  alt="Slideshow memory background"
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.1, ease: 'easeInOut' }}
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{
                    filter: PHOTO_FILTERS.find((f) => f.id === cfg.fullPagePhotoFilter)?.css || 'none',
                  }}
                />
              </AnimatePresence>
              <div
                className="absolute inset-0"
                style={{ background: `rgba(8, 6, 14, ${cfg.fullPagePhotoOverlay ?? 0.45})` }}
              />
            </div>
          ) : (
            <div className="absolute inset-0 overflow-hidden">
              <img
                src={resolveMediaUrl(resolvedBgPhotos[0])}
                alt="Full-page memory backdrop"
                className={`h-full w-full ${
                  cfg.fullPagePhotoFit === 'contain'
                    ? 'object-contain'
                    : cfg.fullPagePhotoFit === 'fill'
                    ? 'object-fill'
                    : 'object-cover'
                }`}
                style={{
                  objectPosition: `${cfg.fullPagePhotoPosX ?? 50}% ${cfg.fullPagePhotoPosY ?? 50}%`,
                  transform: `scale(${cfg.fullPagePhotoScale ?? 1})`,
                  transformOrigin: `${cfg.fullPagePhotoPosX ?? 50}% ${cfg.fullPagePhotoPosY ?? 50}%`,
                  filter: PHOTO_FILTERS.find((f) => f.id === cfg.fullPagePhotoFilter)?.css || 'none',
                }}
              />
              <div
                className="absolute inset-0"
                style={{ background: `rgba(8, 6, 14, ${cfg.fullPagePhotoOverlay ?? 0.45})` }}
              />
            </div>
          )
        ) : (
          <>
            <OccasionMotifOverlay cfg={cfg} />
            <div className="absolute inset-0" style={{ background: safePalette.scrimOverlay }} />
          </>
        )}
      </motion.div>

      {/* Layer 1: Mid Parallax 3D WebGL Scene + Ambient Particles */}
      <motion.div
        style={{ x: layer3dX, y: layer3dY }}
        className="pointer-events-none absolute -inset-4 will-change-transform"
      >
        <Suspense fallback={null}>
          <ThreeBackdrop
            accentColor={cfg.accent}
            secondaryColor={cfg.secondary}
            scene3d={cfg.scene3d}
            atmosphereSpeed={cfg.atmosphereSpeed}
            atmosphereGlow={cfg.atmosphereGlow}
            parallaxDepth={cfg.parallaxDepth}
            motionIntensity={cfg.motionIntensity}
            lightBg={lightBg}
          />
        </Suspense>
        <ParticleOverlay
          type={cfg.particle}
          accent={cfg.accent}
          secondary={cfg.secondary}
          intensity={cfg.motionIntensity}
        />
      </motion.div>

      {/* Layer 2: Interactive Perimeter Props (anchored to upper hero stage above scrolled photo gallery) */}
      <motion.div
        style={{ x: layerDecorX, y: layerDecorY }}
        className={`pointer-events-none absolute inset-x-0 top-0 ${
          compact ? 'h-[420px] lg:h-[520px]' : fullScreen ? 'h-[100dvh]' : 'h-[640px]'
        } will-change-transform`}
      >
        <InteractiveDecorLayer
          cfg={cfg}
          fireworksBursts={fireworksBursts}
          onLaunchFirework={launchFireworkAt}
          compact={compact}
        />
      </motion.div>

      {/* Top Controls Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-6 lg:px-10 pt-4 sm:pt-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-widest border backdrop-blur-md"
            style={{
              borderColor: `${cfg.accent}66`,
              color: cfg.accent,
              background: lightBg ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.45)',
            }}
          >
            {greeting.occasionName} • {greeting.experienceType}
          </span>
          {greeting.themeName && (
            <span
              className="hidden sm:inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium border backdrop-blur-md"
              style={{
                borderColor: `${cfg.secondary || cfg.accent}44`,
                background: lightBg ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.35)',
              }}
            >
              {greeting.themeName}
            </span>
          )}
          {viewerName && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium border backdrop-blur-md"
              style={{
                borderColor: `${cfg.accent}55`,
                background: lightBg ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.45)',
              }}
            >
              <span>Viewing as {viewerName}</span>
              {onChangeViewerName && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeViewerName();
                  }}
                  className="underline opacity-85 hover:opacity-100"
                  style={{ color: cfg.accent }}
                >
                  Switch
                </button>
              )}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {revealed && !compact && (
            <>
              <button
                type="button"
                onClick={fireBurst}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md hover:scale-105 transition"
              >
                <PartyPopper className="h-3.5 w-3.5" style={{ color: cfg.accent }} /> Celebrate
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDownloadOpen(true);
                }}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md hover:scale-105 transition"
              >
                <Download className="h-3.5 w-3.5" style={{ color: cfg.accent }} /> Download Offline
              </button>
            </>
          )}

          {(greeting.customMusicUrl || greeting.musicAudioUrl) && (
            <AudioPlayer
              src={greeting.customMusicUrl || greeting.musicAudioUrl}
              title={greeting.customMusicTitle || greeting.musicTitle || 'Celebration Score'}
              startSec={greeting.musicStartSec ?? 0}
              clipDurationSec={greeting.musicDurationSec ?? 0}
              autoPlay={fullScreen || (revealed && !compact)}
              occasionSlug={greeting.occasionSlug}
            />
          )}
        </div>
      </div>

      {/* Layer 3: Foreground Smart Text Safe-Zone Stage */}
      <AnimatePresence mode="wait">
        {!revealed ? (
          <motion.div key="surprise" exit={{ opacity: 0, scale: 0.96 }}>
            <SurpriseReveal
              revealType={greeting.surpriseRevealType || cfg.recommendedReveal || 'GIFT_BOX'}
              recipientName={greeting.recipientName || 'Friend'}
              senderName={greeting.senderName || 'Someone Special'}
              accent={cfg.accent}
              onReveal={() => setRevealed(true)}
            />
          </motion.div>
        ) : (
          <motion.div
            key="content"
            style={{ rotateX: cardTiltX, rotateY: cardTiltY }}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className={`relative z-20 mx-auto ${
              compact
                ? 'max-w-lg px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5'
                : fullScreen
                ? 'max-w-5xl px-4 sm:px-10 lg:px-14 py-8 sm:py-12 space-y-6 sm:space-y-7'
                : 'max-w-4xl px-4 sm:px-10 lg:px-14 py-8 sm:py-10 space-y-6 sm:space-y-7'
            } text-center will-change-transform`}
          >
            {showSafeZoneGuide && (
              <div className="pointer-events-none absolute inset-4 rounded-3xl border-2 border-dashed border-emerald-400/75">
                <span className="absolute -top-3 left-4 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-slate-950">
                  <ShieldCheck className="h-3 w-3" /> Smart Text Safe-Zone
                </span>
              </div>
            )}

            {/* Header */}
            <div className={isMarquee ? 'py-3 border-y border-white/15' : ''}>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.95 }}
                className="text-xs uppercase tracking-[0.28em] font-semibold"
                style={{ color: cfg.accent }}
              >
                {greeting.relationship ? `For my ${greeting.relationship}` : 'Especially For You'}
              </motion.p>
              <h1
                className={`mt-2 font-bold break-words ${
                  isMarquee
                    ? 'text-3xl sm:text-5xl lg:text-6xl tracking-tight uppercase'
                    : compact
                    ? 'text-2xl sm:text-3xl lg:text-4xl'
                    : 'text-3xl sm:text-5xl lg:text-6xl'
                }`}
              >
                {greeting.recipientName || 'Dear Friend'}
              </h1>

              {stickers.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {stickers.map((st, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold border shadow-sm backdrop-blur-md"
                      style={{
                        borderColor: `${cfg.accent}66`,
                        background: lightBg ? 'rgba(255,255,255,0.72)' : `${cfg.accent}24`,
                        color: safePalette.primaryText,
                      }}
                    >
                      <Sparkles className="h-3 w-3" style={{ color: cfg.accent }} /> {st}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {greeting.experienceType === 'CINEMATIC' && greeting.videoUrl && (
              <VideoPlayer videoUrl={greeting.videoUrl} title={greeting.recipientName} />
            )}

            {/* Storybook Mode Navigation Tabs */}
            {isStorybook && (chapters.length > 0 || photos.length > 0) && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setStoryTab('letter')}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold transition border"
                  style={
                    storyTab === 'letter'
                      ? { background: cfg.accent, color: '#0f172a', borderColor: cfg.accent }
                      : { borderColor: `${cfg.accent}44`, background: safePalette.safeSurface }
                  }
                >
                  Heartfelt Letter
                </button>
                {chapters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setStoryTab('chapters')}
                    className="inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold transition border"
                    style={
                      storyTab === 'chapters'
                        ? { background: cfg.accent, color: '#0f172a', borderColor: cfg.accent }
                        : { borderColor: `${cfg.accent}44`, background: safePalette.safeSurface }
                    }
                  >
                    <BookOpen className="h-3.5 w-3.5" /> Story Chapters ({chapters.length})
                  </button>
                )}
                {photos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setStoryTab('photos')}
                    className="rounded-full px-4 py-1.5 text-xs font-semibold transition border"
                    style={
                      storyTab === 'photos'
                        ? { background: cfg.accent, color: '#0f172a', borderColor: cfg.accent }
                        : { borderColor: `${cfg.accent}44`, background: safePalette.safeSurface }
                    }
                  >
                    Memory Reel ({photos.length})
                  </button>
                )}
              </div>
            )}

            {/* Main Content Body inside Safe-Zone */}
            <div className={isSplit ? 'grid gap-6 md:grid-cols-12 items-center text-left' : 'space-y-7'}>
              {showTopCarousel && activePhoto && (
                <div
                  className={`relative overflow-hidden shadow-xl transition-all ${
                    photoFrame === 'polaroid'
                      ? 'rounded-xl bg-white p-3 pb-7 text-slate-900 shadow-2xl rotate-[0.8deg]'
                      : photoFrame === 'film-strip'
                      ? 'rounded-lg bg-zinc-950 p-2 border-y-8 border-dashed border-zinc-600'
                      : photoFrame === 'arch'
                      ? 'rounded-t-full rounded-b-2xl border-2 p-2 bg-black/30'
                      : 'rounded-2xl border border-white/20 bg-black/30'
                  } ${isSplit ? 'md:col-span-5' : 'mx-auto max-w-xl'}`}
                  style={photoFrame === 'arch' ? { borderColor: cfg.accent } : undefined}
                >
                  {activePhoto.stickerTag && (
                    <span
                      className="absolute right-4 top-4 z-10 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-950 shadow-md"
                      style={{ background: cfg.accent }}
                    >
                      {activePhoto.stickerTag}
                    </span>
                  )}
                  <div
                    className={`relative aspect-[16/10] w-full overflow-hidden ${
                      photoFrame === 'arch' ? 'rounded-t-full rounded-b-xl' : 'rounded-lg'
                    }`}
                  >
                    {activePhoto.mediaType === 'VIDEO' ? (
                      <video
                        src={resolveMediaUrl(activePhoto.mediaUrl)}
                        muted
                        loop
                        autoPlay
                        playsInline
                        controls
                        className="h-full w-full object-cover bg-black"
                        style={{ filter: photoFilterCss }}
                      />
                    ) : (
                      <img
                        src={resolveMediaUrl(activePhoto.mediaUrl)}
                        alt={activePhoto.caption || 'Memory'}
                        className="h-full w-full object-cover transition duration-500"
                        style={{ filter: photoFilterCss }}
                      />
                    )}
                    {activePhoto.caption && photoFrame !== 'polaroid' && (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 p-3 text-sm text-white">
                        {activePhoto.caption}
                      </div>
                    )}
                  </div>
                  {photoFrame === 'polaroid' && (
                    <p className="mt-2.5 text-center text-xs font-semibold text-slate-700">
                      {activePhoto.caption || `Memory ${activeSlide + 1} of ${photos.length}`}
                    </p>
                  )}
                  {photos.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveSlide((s) => (s - 1 + photos.length) % photos.length)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white hover:bg-black/80"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveSlide((s) => (s + 1) % photos.length)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white hover:bg-black/80"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              )}

              <div className={isSplit ? 'md:col-span-7 space-y-5' : 'space-y-6'}>
                {(!isStorybook || storyTab === 'letter') && (
                  <div className={`${compact ? 'p-4 sm:p-5' : 'p-6 sm:p-8'} ${cardClasses}`} style={cardDynamicStyle}>
                    {/* Synced Word-by-Word Karaoke Highlighting when narrating */}
                    {karaokePlaying && Boolean(greeting.voiceNarrationEnabled) ? (
                      <p className="text-base sm:text-xl leading-relaxed font-sans">
                        {messageWords.map((word, idx) => {
                          const isCurrent = idx === activeWordIdx;
                          const isSpoken = idx < activeWordIdx;
                          return (
                            <span
                              key={idx}
                              className="inline-block mr-1.5 transition-all duration-150 rounded px-0.5"
                              style={
                                isCurrent
                                  ? {
                                      color: '#0f172a',
                                      background: cfg.accent,
                                      transform: 'scale(1.06)',
                                      fontWeight: 700,
                                    }
                                  : isSpoken
                                  ? { color: cfg.accent, opacity: 1 }
                                  : { opacity: 0.72 }
                              }
                            >
                              {word}
                            </span>
                          );
                        })}
                      </p>
                    ) : (
                      <p
                        className={`whitespace-pre-line leading-relaxed font-sans ${
                          compact ? 'text-sm sm:text-base' : 'text-base sm:text-xl'
                        }`}
                      >
                        {messageText}
                      </p>
                    )}

                    {(Boolean(greeting.voiceNarrationEnabled) || (photos.length > 0 && photoLayout !== 'carousel-classic')) && (
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                        {Boolean(greeting.voiceNarrationEnabled) && (
                          <button
                            type="button"
                            onClick={speakMessage}
                            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-slate-950 shadow-md transition hover:scale-105"
                            style={{ background: cfg.accent }}
                          >
                            {karaokePlaying ? (
                              <>
                                <Square className="h-3.5 w-3.5" /> Stop Karaoke Narration
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-4 w-4" /> Play Voice Narration (Karaoke)
                              </>
                            )}
                          </button>
                        )}
                        {photos.length > 0 && photoLayout !== 'carousel-classic' && (
                          <button
                            type="button"
                            onClick={() =>
                              document.getElementById('wishora-photo-gallery')?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'start',
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition hover:scale-105"
                            style={{
                              borderColor: `${cfg.accent}66`,
                              background: safePalette.safeSurface,
                              color: safePalette.primaryText,
                            }}
                          >
                            <Images className="h-3.5 w-3.5" style={{ color: cfg.accent }} />
                            Scroll to {photos.length} {photos.length === 1 ? 'Photo' : 'Memories'}
                            <ArrowDown className="h-3.5 w-3.5" style={{ color: cfg.accent }} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {chapters.length > 0 && (!isStorybook || storyTab === 'chapters') && (
                  <div className="space-y-3 text-left">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest" style={{ color: cfg.accent }}>
                      <BookOpen className="h-3.5 w-3.5" /> Memory Chapters
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {chapters.map((ch, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.08 }}
                          className="rounded-2xl border p-4 text-left backdrop-blur-md"
                          style={{
                            background: safePalette.safeSurface,
                            borderColor: safePalette.safeBorder,
                            color: safePalette.primaryText,
                          }}
                        >
                          {ch.date && (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider"
                              style={{ color: cfg.accent }}
                            >
                              <Calendar className="h-3 w-3" /> {ch.date}
                            </span>
                          )}
                          <h4 className="mt-1 font-bold text-sm">{ch.title}</h4>
                          <p className="mt-1 text-xs opacity-85 leading-relaxed font-sans">{ch.note}</p>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Digital Gift Envelope / Shagun / Voucher */}
            {!compact && (
              <GiftEnvelopeCard giftConfig={giftConfig} accent={cfg.accent} safePalette={safePalette} />
            )}

            {/* Secret Note */}
            {greeting.secretMessage && (
              <div className="mx-auto max-w-lg">
                {!secretUnlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSecretUnlocked(true);
                      fireBurst();
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-dashed px-5 py-3 text-xs font-semibold transition hover:scale-105 backdrop-blur-md"
                    style={{ borderColor: cfg.accent, color: cfg.accent, background: safePalette.safeSurface }}
                  >
                    <Lock className="h-4 w-4" /> Tap to Reveal Secret P.S. Message
                  </button>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="rounded-2xl border p-4 text-sm font-sans backdrop-blur-md"
                    style={{ borderColor: `${cfg.accent}66`, background: safePalette.safeSurface }}
                  >
                    <div
                      className="mb-1 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: cfg.accent }}
                    >
                      <Unlock className="h-3.5 w-3.5" /> Secret Note
                    </div>
                    {greeting.secretMessage}
                  </motion.div>
                )}
              </div>
            )}

            {/* Event Details, Calendar Export & RSVP */}
            {!compact && (
              <EventRsvpCard
                eventConfig={eventConfig}
                greeting={greeting}
                safePalette={safePalette}
                accent={cfg.accent}
                defaultGuestName={viewerName}
              />
            )}

            {/* Scroll-Down Arranged Photo Gallery (1..10 photos with customizable motion & theme) */}
            {photos.length > 0 && photoLayout !== 'carousel-classic' && (
              <PhotoShowcaseGallery
                photos={photos}
                cfg={cfg}
                safePalette={safePalette}
                reducedMotion={reducedMotion}
                compact={compact}
              />
            )}

            {/* Sender Signoff — Only the Name (no platform logo/watermark) */}
            <div className="pt-2">
              <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest opacity-80">
                <Heart className="h-3.5 w-3.5 text-rose-400" /> With warmth from
              </p>
              <p className="mt-1 text-2xl font-bold" style={{ color: cfg.accent }}>
                {greeting.senderName || 'Someone Special'}
              </p>
            </div>

            {/* Interactive Live Reactions + "Send Thank-You Card Back" Loop */}
            {allowReactions && !compact && (
              <div
                className="mx-auto max-w-xl rounded-2xl border p-4 text-left font-sans backdrop-blur-md space-y-3"
                style={{
                  background: safePalette.safeSurface,
                  borderColor: safePalette.safeBorder,
                  color: safePalette.primaryText,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
                    Send an Instant Reaction to {greeting.senderName || 'Sender'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {['❤️', '🥹', '🎉', '🔥', '🙏', '✨'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          setSelectedEmoji(em);
                          submitReaction(em);
                        }}
                        className={`rounded-full px-2 py-1 text-base transition hover:scale-125 ${
                          selectedEmoji === em ? 'bg-white/20 ring-1 ring-amber-400' : ''
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                {greeting.slug && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75 shrink-0">
                      Your Name
                    </span>
                    <input
                      value={responderName}
                      onChange={(e) => setResponderName(e.target.value)}
                      maxLength={100}
                      placeholder="Enter your name"
                      className={`flex-1 rounded-xl border px-3 py-1.5 text-xs focus:outline-none ${
                        lightBg
                          ? 'border-slate-300 bg-white text-slate-900'
                          : 'border-white/15 bg-white/10 text-white placeholder:text-slate-400'
                      }`}
                    />
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Write a quick thank-you note to ${greeting.senderName || 'them'}...`}
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs focus:outline-none ${
                      lightBg
                        ? 'border-slate-300 bg-white text-slate-900'
                        : 'border-white/15 bg-white/10 text-white placeholder:text-slate-400'
                    }`}
                  />
                  <button
                    type="button"
                    disabled={sendingReaction}
                    onClick={() => submitReaction(selectedEmoji)}
                    className="inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:opacity-90"
                    style={{ background: cfg.accent }}
                  >
                    <Send className="h-3.5 w-3.5" /> Send
                  </button>
                </div>

                {reactionSentMsg && (
                  <p className="text-xs font-semibold" style={{ color: cfg.accent }}>
                    {reactionSentMsg}
                  </p>
                )}

                {reactions.length > 0 && (
                  <div className="space-y-1.5 border-t border-white/10 pt-3 max-h-28 overflow-y-auto">
                    {reactions.slice(0, 4).map((r) => (
                      <div key={r.id} className="flex items-center gap-2 text-xs opacity-90">
                        <span>{r.emoji}</span>
                        <span className="font-semibold">{r.reactorName}:</span>
                        <span className="truncate opacity-85">{r.replyMessage || 'Reacted to this greeting!'}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] opacity-80">Want to surprise them back?</span>
                  <button
                    type="button"
                    onClick={startThankYouReply}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition hover:scale-105"
                    style={{ borderColor: `${cfg.accent}66`, color: cfg.accent }}
                  >
                    <Reply className="h-3.5 w-3.5" /> Send a Thank-You Card to {greeting.senderName || 'Sender'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <DownloadKeepsakeModal
        open={downloadOpen}
        onClose={() => setDownloadOpen(false)}
        greeting={greeting}
        unlockedPassword={unlockedPassword}
      />
    </div>
  );
}
