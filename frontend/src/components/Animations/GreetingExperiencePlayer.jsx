import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ChevronLeft, ChevronRight, Lock, Unlock, Volume2, Square, Play, Sparkles, Heart,
  Download, PartyPopper, Send, BookOpen, Calendar, ShieldCheck, Reply, ArrowDown, Images,
  X, Loader2, Check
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
  resolvePhotoFitMode,
} from '../../utils/themeUtils';
import { playPopSound, playSparkleChime } from '../../utils/soundEffects';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useStopAudioOnLeave } from '../../hooks/useStopAudioOnLeave';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';
import { resolveMediaUrl, wishoraApi } from '../../services/api';

function formatVoiceTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function getMessageCardClasses(cardStyle, lightBg) {
  switch (cardStyle) {
    case 'royal-frame':
      return 'rounded-3xl border-2 backdrop-blur-[2px] shadow-2xl';
    case 'polaroid':
      return 'rounded-2xl border-4 backdrop-blur-[2px] shadow-2xl -rotate-[0.5deg]';
    case 'neon-cyber':
      return 'rounded-3xl border-2 backdrop-blur-[2px] shadow-2xl';
    case 'editorial':
      return lightBg
        ? 'rounded-2xl border-y-2 border-slate-900/30 backdrop-blur-[2px]'
        : 'rounded-2xl border-y-2 border-white/30 backdrop-blur-[2px]';
    case 'parchment':
      return lightBg
        ? 'rounded-2xl border border-amber-900/30 backdrop-blur-[2px] shadow-xl'
        : 'rounded-2xl border border-amber-200/40 backdrop-blur-[2px] shadow-xl';
    case 'cinema-letterbox':
      return 'rounded-xl border border-white/30 backdrop-blur-[2px] shadow-2xl';
    default:
      return 'rounded-3xl border backdrop-blur-[2px] shadow-xl';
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
}) {
  const cfg = parseThemeConfig(greeting.themeConfigJson);
  const safePalette = getSafeTextPalette(cfg);
  const { lightBg } = safePalette;
  const reducedMotion = useReducedMotion();
  const { updateDraft } = useGreetingDraft();
  const navigate = useNavigate();

  const hasOpeningEffect = Boolean(
    greeting.surpriseRevealType && greeting.surpriseRevealType !== 'NONE'
  );
  const [revealed, setRevealed] = useState(
    autoStartReveal || (!hasOpeningEffect && greeting.experienceType === 'CLASSIC')
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [storyTab, setStoryTab] = useState('letter');
  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [reactions, setReactions] = useState(() => greeting.reactions || []);
  const [responderName, setResponderName] = useState(() => viewerName || greeting.recipientName || '');
  const [replyText, setReplyText] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('❤️');
  const [replyOpen, setReplyOpen] = useState(false);
  const [sendingReaction, setSendingReaction] = useState(false);
  const [reactionSentMsg, setReactionSentMsg] = useState('');
  const [replyError, setReplyError] = useState('');
  const [fireworksBursts, setFireworksBursts] = useState([]);
  const [downloadOpen, setDownloadOpen] = useState(false);

  // Attached voice audio playback state (with optional synced word highlight)
  const [karaokePlaying, setKaraokePlaying] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState(-1);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioCurrent, setAudioCurrent] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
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

  const rawVoiceSrc =
    greeting.customVoiceUrl ||
    (greeting.voiceAudioUrl && !greeting.voiceAudioUrl.includes('-dev-chime')
      ? greeting.voiceAudioUrl
      : '');
  const hasVoiceAudio = Boolean(rawVoiceSrc);

  const stopNarration = () => {
    if (karaokeTimerRef.current) {
      clearInterval(karaokeTimerRef.current);
      karaokeTimerRef.current = null;
    }
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
    }
    setKaraokePlaying(false);
    setActiveWordIdx(-1);
    setAudioProgress(0);
    setAudioCurrent(0);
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

  useEffect(() => {
    if (!replyOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setReplyOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [replyOpen]);

  useEffect(() => {
    stopNarration();
    setAudioDuration(0);
  }, [rawVoiceSrc]);

  const speakMessage = () => {
    if (karaokePlaying) {
      stopNarration();
      return;
    }

    const audioSrc = resolveMediaUrl(rawVoiceSrc);
    if (!audioSrc) return;

    const audio = new Audio(audioSrc);
    voiceAudioRef.current = audio;
    setKaraokePlaying(true);
    setActiveWordIdx(0);
    setAudioProgress(0);
    setAudioCurrent(0);
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setAudioDuration(audio.duration);
      }
    };
    audio.ontimeupdate = () => {
      if (!audio.duration) return;
      setAudioCurrent(audio.currentTime);
      setAudioDuration(audio.duration);
      setAudioProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
      if (messageWords.length > 0) {
        const idx = Math.min(
          messageWords.length - 1,
          Math.floor((audio.currentTime / audio.duration) * messageWords.length)
        );
        setActiveWordIdx(idx);
      }
    };
    audio.onended = () => stopNarration();
    audio.onerror = () => stopNarration();
    audio.play().catch(() => stopNarration());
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
    setReplyError('');
    if (!greeting.slug) {
      fireBurst();
      setReactions((prev) => [
        {
          id: Date.now(),
          emoji,
          reactorName: responderName.trim() || greeting.recipientName || 'Preview',
          replyMessage: replyText.trim() || null,
        },
        ...prev,
      ]);
      setReplyText('');
      setReactionSentMsg(`Preview reply added — ${greeting.senderName || 'Sender'} will be notified on live links!`);
      setTimeout(() => {
        setReplyOpen(false);
      }, 1100);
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
      setReactionSentMsg(`Notification sent to ${greeting.senderName || 'Sender'}!`);
      fireBurst();
      setTimeout(() => {
        setReplyOpen(false);
      }, 1100);
    } catch (err) {
      setReplyError(err?.response?.data?.message || 'Could not send your reply right now. Please try again.');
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
    background: safePalette.safeSurface,
    borderColor:
      cfg.cardStyle === 'polaroid'
        ? lightBg
          ? 'rgba(15, 23, 42, 0.25)'
          : 'rgba(255, 255, 255, 0.65)'
        : cfg.cardStyle === 'parchment'
        ? lightBg
          ? 'rgba(120, 53, 15, 0.3)'
          : 'rgba(253, 230, 138, 0.42)'
        : cfg.cardStyle === 'cinema-letterbox'
        ? 'rgba(255, 255, 255, 0.28)'
        : safePalette.safeBorder,
    color: safePalette.primaryText,
    textShadow: safePalette.textShadow,
    ...(cfg.cardStyle === 'royal-frame'
      ? { borderColor: cfg.accent, boxShadow: `0 0 36px ${cfg.accent}24` }
      : cfg.cardStyle === 'neon-cyber'
      ? { borderColor: cfg.accent, boxShadow: `0 0 28px ${cfg.accent}40, inset 0 0 20px ${cfg.secondary || cfg.accent}14` }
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
        className={`pointer-events-none absolute will-change-transform ${
          (cfg.bgMode === 'photo' && (cfg.fullPagePhotoFit === 'contain' || cfg.fullPagePhotoFit === 'smart')) ||
          (cfg.bgMode === 'video' && (cfg.fullPageVideoFit === 'contain' || cfg.fullPageVideoFit === 'smart'))
            ? 'inset-0'
            : '-inset-4'
        }`}
      >
        {cfg.bgMode === 'video' && cfg.fullPageVideoUrl ? (
          <div className="absolute inset-0 overflow-hidden bg-black">
            {(cfg.fullPageVideoFit === 'smart' || cfg.fullPageVideoFit === 'contain') && (
              <video
                src={resolveMediaUrl(cfg.fullPageVideoUrl)}
                autoPlay
                loop
                playsInline
                muted
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
              />
            )}
            <video
              ref={bgVideoRef}
              src={resolveMediaUrl(cfg.fullPageVideoUrl)}
              autoPlay
              loop
              playsInline
              muted={cfg.fullPageVideoMuted !== false || !revealed}
              className={`relative z-[1] h-full w-full ${
                cfg.fullPageVideoFit === 'contain' || cfg.fullPageVideoFit === 'smart'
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
              className="absolute inset-0 z-[2]"
              style={{ background: `rgba(8, 6, 14, ${cfg.fullPageVideoOverlay ?? 0.45})` }}
            />
          </div>
        ) : cfg.bgMode === 'photo' && resolvedBgPhotos.length > 0 ? (
          cfg.bgPhotoStyle === 'collage' ? (
            (() => {
              const collageMeta = getCollageGridMeta(resolvedBgPhotos.length);
              const filterCss = PHOTO_FILTERS.find((f) => f.id === cfg.fullPagePhotoFilter)?.css || 'none';
              const useContainBg = cfg.fullPagePhotoFit !== 'cover' && cfg.fullPagePhotoFit !== 'fill';
              return (
                <div className="absolute inset-0 overflow-hidden bg-black">
                  <div className={`grid h-full w-full gap-0.5 auto-rows-fr ${collageMeta.gridClass}`}>
                    {resolvedBgPhotos.slice(0, 10).map((url, idx) => {
                      const src = resolveMediaUrl(url);
                      return (
                        <div key={idx} className={`relative overflow-hidden ${collageMeta.spanAt(idx)}`}>
                          {useContainBg && (
                            <img
                              src={src}
                              alt=""
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                              style={{ filter: filterCss }}
                            />
                          )}
                          <img
                            src={src}
                            alt={`Collage background ${idx + 1}`}
                            className={`relative z-[1] h-full w-full ${useContainBg ? 'object-contain' : 'object-cover'}`}
                            style={{ filter: filterCss }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div
                    className="absolute inset-0 z-[2]"
                    style={{ background: `rgba(8, 6, 14, ${cfg.fullPagePhotoOverlay ?? 0.45})` }}
                  />
                </div>
              );
            })()
          ) : cfg.bgPhotoStyle === 'slideshow' && resolvedBgPhotos.length > 1 ? (
            (() => {
              const slideUrl = resolveMediaUrl(resolvedBgPhotos[bgSlideIdx % resolvedBgPhotos.length]);
              const filterCss = PHOTO_FILTERS.find((f) => f.id === cfg.fullPagePhotoFilter)?.css || 'none';
              const useContainBg = cfg.fullPagePhotoFit !== 'cover' && cfg.fullPagePhotoFit !== 'fill';
              return (
                <div className="absolute inset-0 overflow-hidden bg-black">
                  <AnimatePresence mode="sync">
                    <motion.div
                      key={resolvedBgPhotos[bgSlideIdx % resolvedBgPhotos.length]}
                      initial={{ opacity: 0, scale: useContainBg ? 1.02 : 1.05 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1.1, ease: 'easeInOut' }}
                      className="absolute inset-0 h-full w-full"
                    >
                      {useContainBg && (
                        <img
                          src={slideUrl}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                          style={{ filter: filterCss }}
                        />
                      )}
                      <img
                        src={slideUrl}
                        alt="Slideshow memory background"
                        className={`relative z-[1] h-full w-full ${useContainBg ? 'object-contain' : 'object-cover'}`}
                        style={{ filter: filterCss }}
                      />
                    </motion.div>
                  </AnimatePresence>
                  <div
                    className="absolute inset-0 z-[2]"
                    style={{ background: `rgba(8, 6, 14, ${cfg.fullPagePhotoOverlay ?? 0.45})` }}
                  />
                </div>
              );
            })()
          ) : (
            (() => {
              const singleUrl = resolveMediaUrl(resolvedBgPhotos[0]);
              const filterCss = PHOTO_FILTERS.find((f) => f.id === cfg.fullPagePhotoFilter)?.css || 'none';
              const isSmartOrContain = cfg.fullPagePhotoFit === 'smart' || cfg.fullPagePhotoFit === 'contain';
              return (
                <div className="absolute inset-0 overflow-hidden bg-black">
                  {isSmartOrContain && (
                    <img
                      src={singleUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                      style={{ filter: filterCss }}
                    />
                  )}
                  <img
                    src={singleUrl}
                    alt="Full-page memory backdrop"
                    className={`relative z-[1] h-full w-full ${
                      isSmartOrContain
                        ? 'object-contain'
                        : cfg.fullPagePhotoFit === 'fill'
                        ? 'object-fill'
                        : 'object-cover'
                    }`}
                    style={{
                      objectPosition: `${cfg.fullPagePhotoPosX ?? 50}% ${cfg.fullPagePhotoPosY ?? 50}%`,
                      transform: `scale(${cfg.fullPagePhotoScale ?? 1})`,
                      transformOrigin: `${cfg.fullPagePhotoPosX ?? 50}% ${cfg.fullPagePhotoPosY ?? 50}%`,
                      filter: filterCss,
                    }}
                  />
                  <div
                    className="absolute inset-0 z-[2]"
                    style={{ background: `rgba(8, 6, 14, ${cfg.fullPagePhotoOverlay ?? 0.45})` }}
                  />
                </div>
              );
            })()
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
            {greeting.occasionName}
          </span>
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
          <motion.div
            key="surprise"
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.42 }}
            className="absolute inset-0 z-30 flex items-center justify-center"
          >
            <SurpriseReveal
              revealType={greeting.surpriseRevealType || cfg.recommendedReveal || 'CANDLE_LIGHT_UP'}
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
            <div className={isMarquee ? 'py-3 border-y border-white/15' : ''} style={{ textShadow: safePalette.textShadow }}>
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
                  {(() => {
                    const activeFitMode = resolvePhotoFitMode(cfg, activePhoto.mediaUrl);
                    const activeUseContain = activeFitMode !== 'cover';
                    const activeSrc = resolveMediaUrl(activePhoto.mediaUrl);
                    return (
                      <div
                        className={`relative w-full overflow-hidden ${
                          activeUseContain
                            ? compact
                              ? 'bg-black h-[260px] sm:h-[300px]'
                              : 'bg-black h-[46dvh] sm:h-[60dvh]'
                            : 'aspect-[16/10]'
                        } ${photoFrame === 'arch' ? 'rounded-t-full rounded-b-xl' : 'rounded-lg'}`}
                      >
                        {activePhoto.mediaType === 'VIDEO' ? (
                          <>
                            {activeUseContain && (
                              <>
                                <video
                                  src={activeSrc}
                                  muted
                                  loop
                                  autoPlay
                                  playsInline
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                                  style={{ filter: photoFilterCss }}
                                />
                                <div className="pointer-events-none absolute inset-0 bg-black/20" aria-hidden="true" />
                              </>
                            )}
                            <video
                              src={activeSrc}
                              muted
                              loop
                              autoPlay
                              playsInline
                              controls
                              className={`relative z-[1] h-full w-full ${
                                activeUseContain ? 'object-contain' : 'object-cover bg-black'
                              }`}
                              style={{ filter: photoFilterCss }}
                            />
                          </>
                        ) : (
                          <>
                            {activeUseContain && (
                              <>
                                <img
                                  src={activeSrc}
                                  alt=""
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                                  style={{ filter: photoFilterCss }}
                                />
                                <div className="pointer-events-none absolute inset-0 bg-black/20" aria-hidden="true" />
                              </>
                            )}
                            <img
                              src={activeSrc}
                              alt={activePhoto.caption || 'Memory'}
                              className={`relative z-[1] h-full w-full transition duration-500 ${
                                activeUseContain ? 'object-contain' : 'object-cover'
                              }`}
                              style={{ filter: photoFilterCss }}
                            />
                          </>
                        )}
                        {activePhoto.caption && photoFrame !== 'polaroid' && (
                          <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 p-3 text-sm text-white">
                            {activePhoto.caption}
                          </div>
                        )}
                      </div>
                    );
                  })()}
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
                    {/* Synced Word-by-Word Highlighting while attached voice audio plays */}
                    {karaokePlaying && hasVoiceAudio ? (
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

                    {(hasVoiceAudio || (photos.length > 0 && photoLayout !== 'carousel-classic')) && (
                      <div
                        className="mt-6 flex flex-wrap items-center justify-center gap-2.5 border-t pt-4"
                        style={{ borderColor: lightBg ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.12)' }}
                      >
                        {hasVoiceAudio && (
                          <button
                            type="button"
                            onClick={speakMessage}
                            className="relative inline-flex items-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:scale-[1.03] active:scale-[0.98]"
                            style={{ background: cfg.accent }}
                          >
                            {karaokePlaying && (
                              <span
                                className="pointer-events-none absolute inset-y-0 left-0 bg-white/30 transition-[width] duration-150"
                                style={{ width: `${audioProgress}%` }}
                              />
                            )}
                            <span className="relative z-10 inline-flex items-center gap-2">
                              {karaokePlaying ? (
                                <>
                                  <Square className="h-3.5 w-3.5" />
                                  <span>
                                    Stop Audio
                                    {audioDuration > 0
                                      ? ` (${formatVoiceTime(audioCurrent)} / ${formatVoiceTime(audioDuration)})`
                                      : ''}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Play className="h-3.5 w-3.5 fill-current" />
                                  <span>
                                    Play Voice Audio
                                    {audioDuration > 0 ? ` (${formatVoiceTime(audioDuration)})` : ''}
                                  </span>
                                </>
                              )}
                            </span>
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
                            className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-semibold transition hover:scale-105"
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
                          className="rounded-2xl border p-4 text-left backdrop-blur-[2px]"
                          style={{
                            background: safePalette.safeSurface,
                            borderColor: safePalette.safeBorder,
                            color: safePalette.primaryText,
                            textShadow: safePalette.textShadow,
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
                    className="inline-flex items-center gap-2 rounded-2xl border border-dashed px-5 py-3 text-xs font-semibold transition hover:scale-105 backdrop-blur-[2px]"
                    style={{ borderColor: cfg.accent, color: cfg.accent, background: safePalette.safeSurface, textShadow: safePalette.textShadow }}
                  >
                    <Lock className="h-4 w-4" /> Tap to Reveal Secret P.S. Message
                  </button>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="rounded-2xl border p-4 text-sm font-sans backdrop-blur-[2px]"
                    style={{ borderColor: `${cfg.accent}66`, background: safePalette.safeSurface, color: safePalette.primaryText, textShadow: safePalette.textShadow }}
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
            <div className="pt-2" style={{ textShadow: safePalette.textShadow }}>
              <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest opacity-80">
                <Heart className="h-3.5 w-3.5 text-rose-400" /> With warmth from
              </p>
              <p className="mt-1 text-2xl font-bold" style={{ color: cfg.accent }}>
                {greeting.senderName || 'Someone Special'}
              </p>
            </div>

            {/* Compact Reply Button — Opens modal to send reply & notify sender */}
            {allowReactions && !compact && (
              <div className="flex flex-col items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setReplyError('');
                    setReactionSentMsg('');
                    setReplyOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-slate-950 shadow-xl transition hover:scale-[1.04] active:scale-[0.98]"
                  style={{
                    background: cfg.accent,
                    boxShadow: `0 10px 30px ${cfg.accent}44`,
                  }}
                >
                  <Send className="h-4 w-4" />
                  Reply to {greeting.senderName || 'Sender'}
                </button>

                {reactionSentMsg && !replyOpen && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: cfg.accent }}>
                    <Check className="h-3.5 w-3.5" /> {reactionSentMsg}
                  </p>
                )}

                {!reactionSentMsg && reactions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyError('');
                      setReplyOpen(true);
                    }}
                    className="text-[11px] font-medium opacity-75 hover:opacity-100 underline-offset-2 hover:underline"
                  >
                    {reactions.length} {reactions.length === 1 ? 'reply sent' : 'replies sent'}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reply & Notify Modal */}
      <AnimatePresence>
        {replyOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setReplyOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border p-6 text-left font-sans shadow-2xl space-y-4"
              style={{
                background: lightBg ? 'rgba(255,255,255,0.97)' : 'rgba(15,23,42,0.96)',
                borderColor: `${cfg.accent}55`,
                color: lightBg ? '#0f172a' : '#f8fafc',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl font-bold">
                    Reply to {greeting.senderName || 'Sender'}
                  </h3>
                  <p className="mt-0.5 text-xs opacity-75">
                    Sending your reply notifies {greeting.senderName || 'them'} immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyOpen(false)}
                  aria-label="Close reply dialog"
                  className={`rounded-full p-1.5 transition ${
                    lightBg ? 'hover:bg-slate-200/80 text-slate-600' : 'hover:bg-white/10 text-slate-300'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider opacity-70">
                  Reaction
                </span>
                <div className="flex items-center gap-1.5">
                  {['❤️', '🥹', '🎉', '🔥', '🙏', '✨'].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setSelectedEmoji(em)}
                      className={`rounded-full px-2.5 py-1 text-base transition hover:scale-110 ${
                        selectedEmoji === em
                          ? 'bg-amber-400/20 ring-2 ring-amber-400 scale-110'
                          : lightBg
                          ? 'hover:bg-slate-100'
                          : 'hover:bg-white/10'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider opacity-75">
                  Your Name
                </label>
                <input
                  value={responderName}
                  onChange={(e) => setResponderName(e.target.value)}
                  maxLength={100}
                  placeholder="Enter your name"
                  className={`w-full rounded-xl border px-3.5 py-2 text-sm focus:border-amber-400 focus:outline-none ${
                    lightBg
                      ? 'border-slate-300 bg-white text-slate-900'
                      : 'border-white/15 bg-white/10 text-white placeholder:text-slate-400'
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider opacity-75">
                  Message
                </label>
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Write a quick note to ${greeting.senderName || 'them'}...`}
                  className={`w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm focus:border-amber-400 focus:outline-none ${
                    lightBg
                      ? 'border-slate-300 bg-white text-slate-900'
                      : 'border-white/15 bg-white/10 text-white placeholder:text-slate-400'
                  }`}
                />
              </div>

              {replyError && (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
                  {replyError}
                </p>
              )}

              {reactionSentMsg && (
                <p
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                  style={{ background: `${cfg.accent}22`, color: cfg.accent }}
                >
                  <Check className="h-3.5 w-3.5" /> {reactionSentMsg}
                </p>
              )}

              <button
                type="button"
                disabled={sendingReaction}
                onClick={() => submitReaction(selectedEmoji)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:opacity-95 disabled:opacity-60"
                style={{ background: cfg.accent }}
              >
                {sendingReaction ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {sendingReaction
                  ? 'Sending Notification...'
                  : `Send Reply & Notify ${greeting.senderName || 'Sender'}`}
              </button>

              {reactions.length > 0 && (
                <div
                  className="space-y-1.5 border-t pt-3 max-h-28 overflow-y-auto"
                  style={{ borderColor: lightBg ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.12)' }}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
                    Recent Replies
                  </p>
                  {reactions.slice(0, 4).map((r) => (
                    <div key={r.id} className="flex items-center gap-2 text-xs opacity-90">
                      <span>{r.emoji}</span>
                      <span className="font-semibold">{r.reactorName}:</span>
                      <span className="truncate opacity-85">{r.replyMessage || 'Sent a reaction'}</span>
                    </div>
                  ))}
                </div>
              )}

              <div
                className="flex items-center justify-between gap-2 border-t pt-3"
                style={{ borderColor: lightBg ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.12)' }}
              >
                <span className="text-[11px] opacity-75">Want to send a card back?</span>
                <button
                  type="button"
                  onClick={startThankYouReply}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition hover:opacity-90"
                  style={{ borderColor: `${cfg.accent}66`, color: cfg.accent }}
                >
                  <Reply className="h-3 w-3" /> Send Thank-You Card
                </button>
              </div>
            </motion.div>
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
