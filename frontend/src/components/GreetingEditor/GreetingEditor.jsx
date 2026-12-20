import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Palette, Sliders, User, MessageSquare, Image as ImageIcon, Music, Sparkles,
  Wand2, RefreshCw, Languages, Upload, ArrowUp, ArrowDown, ArrowRight, Trash2, Lock, Unlock, Crop, Maximize2,
  Mic, Square, Play, Check, Film, Loader2, Plus, BookOpen, Eye, EyeOff, RotateCcw, ShieldCheck, Volume2, X,
  Monitor, Smartphone, ChevronDown, Gift, Flame, Layers, Timer, Mail, KeyRound, Sun, Lightbulb, Snowflake, Star
} from 'lucide-react';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useStopAudioOnLeave } from '../../hooks/useStopAudioOnLeave';
import { resolveMediaUrl, wishoraApi } from '../../services/api';
import {
  LANGUAGES,
  TONES,
  REVEAL_TYPES,
  EMOTION_OPTIONS,
  STICKER_PRESETS,
  MAX_PHOTOS_PER_GREETING,
  PHOTO_FILTERS,
  PHOTO_FIT_OPTIONS,
  PHOTO_FRAME_STYLES,
  PHOTO_LAYOUT_THEMES,
  PHOTO_MOTION_OPTIONS,
  PHOTO_MOTION_SPEEDS,
  parseThemeConfig,
  resolvePhotoFitMode,
  safeParseJsonArray,
} from '../../utils/themeUtils';
import GreetingExperiencePlayer from '../Animations/GreetingExperiencePlayer';
import ShareModal from './ShareModal';
import ThemeDesignerPanel from './ThemeDesignerPanel';
import MusicImporterClipper from './MusicImporterClipper';
import PhotoCropModal from './PhotoCropModal';
import FullPagePhotoDragStudio from './FullPagePhotoDragStudio';
import TemplateCoverflowCarousel from './TemplateCoverflowCarousel';
import LinkTimingPanel, { computeTimingSummary, formatReadableDuration } from './LinkTimingPanel';

const AUDIO_ATTACHMENT_ACCEPT =
  'audio/*,.mp3,.m4a,.mp4a,.wav,.aac,.ogg,.opus,.flac,.webm,.wma,.amr,.aiff,.aif,.caf,.3ga,.mka,.mid,.midi';

function formatRecordTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

const REVEAL_ICON_MAP = {
  CANDLE_LIGHT_UP: Flame,
  SUNRISE_DAWN: Sun,
  BULB_GLOW: Lightbulb,
  CANDLE_BLOW_WISH: Flame,
  FIREWORK_IGNITE: Sparkles,
  DIYA_AURA: Flame,
  CONSTELLATION_CONNECT: Star,
  CURTAIN_SPOTLIGHT: Maximize2,
  FROST_MELT: Snowflake,
  WAX_ENVELOPE_GLOW: ShieldCheck,
  GIFT_BOX: Gift,
  CANDLES: Flame,
  DIYA_LIGHT: Sparkles,
  SCRATCH_CARD: Layers,
  COUNTDOWN_POP: Timer,
  WAX_SEAL: ShieldCheck,
  ENVELOPE: Mail,
  CURTAIN: Maximize2,
  HEART_LOCK: KeyRound,
};

function PhotoLayoutWireframe({ layoutId }) {
  const box = 'w-12 h-8 shrink-0 rounded border border-current/25 bg-black/15 dark:bg-white/[0.04] p-1 flex items-center justify-center overflow-hidden';
  if (layoutId === 'polaroid-scatter') {
    return (
      <div className={`${box} gap-1`}>
        <span className="h-5 w-3.5 rounded-[2px] border border-current/45 bg-current/10 -rotate-6" />
        <span className="h-5 w-3.5 rounded-[2px] border border-current/60 bg-current/15 rotate-6 translate-y-0.5" />
      </div>
    );
  }
  if (layoutId === 'bento-collage') {
    return (
      <div className={`${box} grid grid-cols-3 gap-0.5`}>
        <span className="col-span-2 h-full rounded-[2px] bg-current/25 border border-current/40" />
        <div className="flex flex-col gap-0.5 h-full">
          <span className="flex-1 rounded-[2px] bg-current/20" />
          <span className="flex-1 rounded-[2px] bg-current/15" />
        </div>
      </div>
    );
  }
  if (layoutId === 'filmstrip-reel') {
    return (
      <div className={`${box} flex-col justify-between px-0.5 py-0.5`}>
        <div className="w-full flex justify-between px-0.5"><span className="h-0.5 w-1 bg-current/50" /><span className="h-0.5 w-1 bg-current/50" /><span className="h-0.5 w-1 bg-current/50" /></div>
        <div className="w-full flex gap-0.5 px-0.5"><span className="h-3 flex-1 bg-current/25 rounded-[1px]" /><span className="h-3 flex-1 bg-current/25 rounded-[1px]" /></div>
        <div className="w-full flex justify-between px-0.5"><span className="h-0.5 w-1 bg-current/50" /><span className="h-0.5 w-1 bg-current/50" /><span className="h-0.5 w-1 bg-current/50" /></div>
      </div>
    );
  }
  if (layoutId === 'arch-gallery') {
    return (
      <div className={`${box} gap-1`}>
        <span className="h-5 w-3 rounded-t-full border border-current/55 bg-current/15" />
        <span className="h-5 w-3 rounded-t-full border border-current/55 bg-current/15" />
      </div>
    );
  }
  if (layoutId === 'timeline-zig') {
    return (
      <div className={`${box} relative`}>
        <span className="h-full w-[1px] bg-current/45" />
        <span className="absolute left-1.5 top-1 h-2 w-3 rounded-[1px] bg-current/30" />
        <span className="absolute right-1.5 bottom-1 h-2 w-3 rounded-[1px] bg-current/30" />
      </div>
    );
  }
  if (layoutId === 'full-page-stage') {
    return (
      <div className={`${box} p-0.5`}>
        <span className="h-full w-full rounded-[2px] border border-current/50 bg-current/20" />
      </div>
    );
  }
  return (
    <div className={`${box}`}>
      <span className="h-5 w-7 rounded-[2px] border border-current/55 bg-current/20" />
    </div>
  );
}

const STEPS = [
  { id: 1, label: 'Choose Template', shortLabel: 'Template', icon: Palette },
  { id: 2, label: 'Details & Timing', shortLabel: 'Details', icon: MessageSquare },
  { id: 3, label: 'Style & 3D World', shortLabel: 'Style', icon: Sliders },
  { id: 4, label: 'Photos & Video', shortLabel: 'Media', icon: ImageIcon },
  { id: 5, label: 'Music & Publish', shortLabel: 'Publish', icon: Music },
];

export default function GreetingEditor() {
  const { draft, updateDraft, markStepChanged, unlockStep, resetDraft, resetDraftWith } = useGreetingDraft();
  const [searchParams, setSearchParams] = useSearchParams();
  const maxUnlockedStep = Math.min(5, Math.max(1, Number(draft.maxUnlockedStep) || 1));
  const rawRequestedStep = Math.min(5, Math.max(1, Number(searchParams.get('step')) || 1));
  const step = Math.min(rawRequestedStep, maxUnlockedStep);
  const stepScrollRef = useRef({});
  const leftPanelScrollRef = useRef(null);
  const prevStepRef = useRef(step);
  const restoringStepScrollRef = useRef(false);
  const step2OccasionInputRef = useRef(null);
  const isDesktopPaneScrollActive = () => {
    const el = leftPanelScrollRef.current;
    return Boolean(el && el.scrollHeight > el.clientHeight + 2);
  };
  const readActiveScrollPos = () =>
    isDesktopPaneScrollActive() && leftPanelScrollRef.current
      ? leftPanelScrollRef.current.scrollTop
      : window.scrollY;
  const applyActiveScrollPos = (top) => {
    const paneEl = leftPanelScrollRef.current;
    if (paneEl && paneEl.scrollHeight > paneEl.clientHeight + 2) {
      paneEl.scrollTop = top;
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      window.scrollTo({ top, behavior: 'auto' });
    }
  };
  const setStep = (nextOrUpdater) => {
    const target = typeof nextOrUpdater === 'function' ? nextOrUpdater(step) : nextOrUpdater;
    const bounded = Math.min(5, Math.max(1, Number(target) || 1));
    stepScrollRef.current[step] = readActiveScrollPos();
    if (bounded > maxUnlockedStep) {
      unlockStep(bounded);
    }
    setSearchParams({ step: String(bounded) });
  };
  const [occasions, setOccasions] = useState([]);
  const [occasionThemes, setOccasionThemes] = useState([]);
  const [allThemes, setAllThemes] = useState([]);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [musicList, setMusicList] = useState([]);
  const isMobile = useIsMobile();
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDesignLoading, setAiDesignLoading] = useState(false);
  const [captionIdeas, setCaptionIdeas] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [videoJob, setVideoJob] = useState(null);
  const [publishedGreeting, setPublishedGreeting] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [draftSaved, setDraftSaved] = useState(false);
  const [cropModalState, setCropModalState] = useState(null);
  const setStatusNote = () => {};

  // Live Preview Stage controls
  const [previewRevealMode, setPreviewRevealMode] = useState(false);
  const [previewResetKey, setPreviewResetKey] = useState(0);
  const [showSafeZoneGuide, setShowSafeZoneGuide] = useState(false);
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const previewScrollRef = useRef(null);

  // Easy UX mode, tabs & collapsible sections
  const [studioMode, setStudioMode] = useState(() => {
    try {
      return localStorage.getItem('wishora_studio_mode') === 'pro' ? 'pro' : 'simple';
    } catch {
      return 'simple';
    }
  });
  const [photoStudioTab, setPhotoStudioTab] = useState('memories');
  const [confirmResetDraft, setConfirmResetDraft] = useState(false);
  const [showStep3Badges, setShowStep3Badges] = useState(false);
  const [showStep4Chapters, setShowStep4Chapters] = useState(false);
  const [showStep7Advanced, setShowStep7Advanced] = useState(false);

  const toggleStudioMode = (mode) => {
    setStudioMode(mode);
    const isPro = mode === 'pro';
    setShowStep3Badges(isPro);
    setShowStep4Chapters(isPro);
    setShowStep7Advanced(isPro);
    try {
      localStorage.setItem('wishora_studio_mode', mode);
    } catch {
      // Ignore storage error
    }
  };

  const scrollPreviewTo = (target = 'hero') => {
    const container = previewScrollRef.current;
    if (!container) return;
    if (target === 'hero') {
      container.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const galleryEl = container.querySelector('#wishora-photo-gallery');
    if (galleryEl) {
      const containerRect = container.getBoundingClientRect();
      const targetRect = galleryEl.getBoundingClientRect();
      container.scrollTo({
        top: Math.max(0, container.scrollTop + (targetRect.top - containerRect.top) - 10),
        behavior: 'smooth',
      });
    } else {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }
  };

  // Stickers & Chapters inputs
  const [customSticker, setCustomSticker] = useState('');
  const [newChapter, setNewChapter] = useState({ title: '', date: '', note: '' });

  // Personal voice recording & audio file attachment state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceUploading, setVoiceUploading] = useState(false);
  const [attachedVoiceLabel, setAttachedVoiceLabel] = useState('');
  const mediaRecorderRef = useRef(null);
  const recordingStreamRef = useRef(null);
  const recordTimerRef = useRef(null);
  const recordStartMsRef = useRef(0);
  const chunksRef = useRef([]);
  const voiceFileInputRef = useRef(null);

  // Publish privacy & link options
  const [linkPasswordEnabled, setLinkPasswordEnabled] = useState(false);
  const [linkPassword, setLinkPassword] = useState('');
  const [showLinkPassword, setShowLinkPassword] = useState(false);
  const [customSlug, setCustomSlug] = useState('');

  useEffect(() => {
    wishoraApi.getOccasions().then(setOccasions).catch(() => {});
    wishoraApi.getThemes().then(setAllThemes).catch(() => {});
    wishoraApi.getMusic().then(setMusicList).catch(() => {});
    return () => {
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore cleanup stop errors
        }
      }
      if (recordingStreamRef.current) {
        recordingStreamRef.current.getTracks().forEach((t) => t.stop());
        recordingStreamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!draft.occasionId) return;
    wishoraApi
      .getThemes({ occasionId: draft.occasionId })
      .then((list) => {
        setOccasionThemes(list);
      })
      .catch(() => {});
  }, [draft.occasionId]);

  const effectiveThemeConfigJson = draft.customThemeConfigJson || draft.themeConfigJson;
  const effectiveCfg = parseThemeConfig(effectiveThemeConfigJson);
  const chapters = safeParseJsonArray(draft.chaptersJson, []);
  const stickers = safeParseJsonArray(draft.stickersJson, []);

  useEffect(() => {
    const paneEl = leftPanelScrollRef.current;
    const saveStepScroll = () => {
      if (restoringStepScrollRef.current) return;
      stepScrollRef.current[step] = readActiveScrollPos();
    };
    window.addEventListener('scroll', saveStepScroll, { passive: true });
    paneEl?.addEventListener('scroll', saveStepScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', saveStepScroll);
      paneEl?.removeEventListener('scroll', saveStepScroll);
    };
  }, [step]);

  useEffect(() => {
    const prev = prevStepRef.current;
    if (prev === step) return;
    prevStepRef.current = step;
    if (step > prev) {
      requestAnimationFrame(() => applyActiveScrollPos(0));
      return undefined;
    }
    const savedY = stepScrollRef.current[step] ?? 0;
    restoringStepScrollRef.current = true;
    requestAnimationFrame(() => {
      applyActiveScrollPos(savedY);
      setTimeout(() => {
        restoringStepScrollRef.current = false;
      }, 80);
    });
    return undefined;
  }, [step]);

  const goToStep = (targetStep) => {
    const bounded = Math.min(5, Math.max(1, Number(targetStep) || 1));
    if (bounded > maxUnlockedStep) {
      setErrorMsg(`Please complete Step ${maxUnlockedStep} first using "Next" before moving to Step ${bounded}.`);
      return;
    }
    setErrorMsg('');
    stepScrollRef.current[step] = readActiveScrollPos();
    setSearchParams({ step: String(bounded) });
  };

  const handleContinueStep = () => {
    if (step === 2) {
      if (!draft.occasionName?.trim() || !draft.recipientName.trim() || !draft.senderName.trim()) {
        setErrorMsg('Please enter Occasion, Recipient Name, and Your Name before continuing.');
        return;
      }
      if (!draft.message.trim()) {
        setErrorMsg('Please write or AI-generate your greeting message before continuing.');
        return;
      }
      if (computeTimingSummary(draft).invalidCloseBeforeOpen) {
        setErrorMsg('Close Date & Time must be after Link Opening Date & Time.');
        return;
      }
    }
    setErrorMsg('');
    stepScrollRef.current[step] = readActiveScrollPos();
    const nextStep = Math.min(5, step + 1);
    unlockStep(nextStep);
    setSearchParams({ step: String(nextStep) });
  };

  const patchStudioConfig = (patch, targetStep = 3) => {
    const next = { ...effectiveCfg, ...patch };
    updateDraft({ customThemeConfigJson: JSON.stringify(next) }, { step: targetStep });
  };

  const clearLocalEditorState = ({ keepPublishedModal = false } = {}) => {
    stopVoicePreview();
    stepScrollRef.current = {};
    setCaptionIdeas([]);
    setVideoJob(null);
    if (!keepPublishedModal) {
      setPublishedGreeting(null);
    }
    setErrorMsg('');
    setDraftSaved(false);
    setCustomSticker('');
    setNewChapter({ title: '', date: '', note: '' });
    setLinkPasswordEnabled(false);
    setLinkPassword('');
    setShowLinkPassword(false);
    setCustomSlug('');
    setPreviewRevealMode(false);
  };

  const handleOccasionInputChange = (value) => {
    const trimmed = value.trim();
    const matched = occasions.find(
      (o) =>
        o.name.toLowerCase() === trimmed.toLowerCase() ||
        o.slug.toLowerCase() === trimmed.toLowerCase()
    );
    if (matched) {
      updateDraft(
        {
          occasionId: matched.id,
          occasionSlug: matched.slug,
          occasionName: matched.name,
          customOccasionName: '',
        },
        { step: 2 }
      );
      return;
    }
    const cleanSlug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    updateDraft(
      {
        occasionSlug: cleanSlug || 'celebration',
        occasionName: value,
        customOccasionName: trimmed,
      },
      { step: 2 }
    );
  };

  const handleSelectOccasionInStudio = async (occ) => {
    const isDifferentOccasion = occ.id !== draft.occasionId;
    let list = [];
    try {
      list = await wishoraApi.getThemes({ occasionId: occ.id });
      setOccasionThemes(list);
    } catch {
      // ignore
    }

    if (list.length > 0) {
      const firstTheme = list[0];
      const cfg = parseThemeConfig(firstTheme.configJson);
      const matchingTrack = musicList.find((m) => m.id === firstTheme.recommendedMusicId);
      const fullPatch = {
        occasionId: occ.id,
        occasionSlug: occ.slug,
        occasionName: occ.name,
        customOccasionName: '',
        themeId: firstTheme.id,
        themeName: firstTheme.name,
        themeConfigJson: firstTheme.configJson,
        customThemeConfigJson: '',
        experienceType: firstTheme.experienceType,
        surpriseRevealType: cfg.recommendedReveal || 'GIFT_BOX',
        musicId: firstTheme.recommendedMusicId || 1,
        musicTitle: matchingTrack ? matchingTrack.title : 'Golden Celebration',
        musicAudioUrl: matchingTrack ? matchingTrack.audioUrl : '',
      };
      if (isDifferentOccasion || firstTheme.id !== draft.themeId) {
        resetDraftWith(fullPatch, { step: 1, unlockStep: 2 });
        clearLocalEditorState();
      } else {
        updateDraft(fullPatch, { step: 1 });
      }
      return;
    }

    const occPatch = { occasionId: occ.id, occasionSlug: occ.slug, occasionName: occ.name, customOccasionName: '' };
    if (isDifferentOccasion) {
      resetDraftWith(occPatch, { step: 1, unlockStep: 2 });
      clearLocalEditorState();
    } else {
      updateDraft(occPatch, { step: 1 });
    }
  };

  const handleSelectThemeInStudio = (theme, occOverride = null) => {
    const cfg = parseThemeConfig(theme.configJson);
    const matchingTrack = musicList.find((m) => m.id === theme.recommendedMusicId);
    const isDifferentTheme = theme.id !== draft.themeId;
    const themePatch = {
      occasionId: occOverride ? occOverride.id : theme.occasionId,
      occasionSlug: occOverride ? occOverride.slug : theme.occasionSlug || draft.occasionSlug,
      occasionName: occOverride ? occOverride.name : theme.occasionName,
      customOccasionName: '',
      themeId: theme.id,
      themeName: theme.name,
      themeConfigJson: theme.configJson,
      customThemeConfigJson: '',
      experienceType: theme.experienceType,
      surpriseRevealType: cfg.recommendedReveal || 'GIFT_BOX',
      musicId: theme.recommendedMusicId || 1,
      musicTitle: matchingTrack ? matchingTrack.title : 'Golden Celebration',
      musicAudioUrl: matchingTrack ? matchingTrack.audioUrl : '',
    };
    if (isDifferentTheme) {
      resetDraftWith(themePatch, { step: 1, unlockStep: 2 });
      clearLocalEditorState();
    } else {
      updateDraft(themePatch, { step: 1, unlockStep: 2 });
    }
    setStatusNote(`Applied "${theme.name}" template with ${cfg.scene3d} 3D scene & ${cfg.cardStyle} frame.`);
    unlockStep(2);
    setSearchParams({ step: '2' });
  };

  const handleAiAutoStyle = async () => {
    setErrorMsg('');
    setAiDesignLoading(true);
    try {
      const res = await wishoraApi.suggestDesign({
        occasion: draft.occasionName || 'Birthday',
        emotion: draft.emotion,
        relationship: draft.relationship,
        tone: draft.tone,
        language: draft.language,
        recipientName: draft.recipientName || 'Friend',
        senderName: draft.senderName || 'You',
      });
      const addedMessage = !draft.message.trim() && Boolean(res.suggestedMessage);
      updateDraft({
        themeId: res.recommendedThemeId || draft.themeId,
        themeName: res.recommendedThemeName || draft.themeName,
        themeConfigJson: res.themeConfigJson || draft.themeConfigJson,
        customThemeConfigJson: '',
        surpriseRevealType: res.suggestedRevealType || draft.surpriseRevealType,
        message: draft.message.trim() ? draft.message : res.suggestedMessage,
        secretMessage: draft.secretMessage.trim() ? draft.secretMessage : res.suggestedSecretMessage,
      }, { steps: addedMessage ? [1, 2] : [1] });
      setCaptionIdeas(res.captionIdeas || []);
      setStatusNote(
        `AI Studio matched "${res.recommendedThemeName}" + ${res.suggestedRevealType} reveal (${res.mode} mode).`
      );
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'AI Design Studio is temporarily unavailable.');
    } finally {
      setAiDesignLoading(false);
    }
  };

  const handleAiMessage = async (action) => {
    if (!draft.recipientName.trim()) {
      setErrorMsg('Please enter the recipient name first.');
      setStep(2);
      return;
    }
    setErrorMsg('');
    setAiLoading(true);
    try {
      const res = await wishoraApi.generateAiMessage({
        occasion: draft.occasionName || 'Birthday',
        recipientName: draft.recipientName,
        senderName: draft.senderName || 'Your Friend',
        relationship: draft.relationship,
        tone: draft.tone,
        language: draft.language,
        action,
        existingMessage: draft.message,
      });
      updateDraft({ message: res.message }, { step: 2 });
      setStatusNote(`Generated via ${res.provider} (${res.mode} mode)`);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'AI message service is temporarily unavailable.');
    } finally {
      setAiLoading(false);
    }
  };

  const clearRecordTimer = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  };

  const stopActiveRecording = () => {
    clearRecordTimer();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((t) => t.stop());
      recordingStreamRef.current = null;
    }
    setRecording(false);
  };

  useStopAudioOnLeave(stopActiveRecording);

  const toggleRecording = async () => {
    if (recording) {
      clearRecordTimer();
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;
      const preferredMime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(
        (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(m)
      );
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      setRecordSeconds(0);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        clearRecordTimer();
        const mime = recorder.mimeType || 'audio/webm';
        const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        stream.getTracks().forEach((t) => t.stop());
        recordingStreamRef.current = null;
        if (blob.size === 0) return;
        const elapsedSec = Math.max(1, Math.round((Date.now() - recordStartMsRef.current) / 1000));
        const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: mime });
        setVoiceUploading(true);
        try {
          const uploaded = await wishoraApi.uploadMedia(file, 'voice');
          updateDraft(
            { customVoiceUrl: uploaded.url, voiceAudioUrl: '', voiceNarrationEnabled: true },
            { step: 5 }
          );
          setAttachedVoiceLabel(`Recorded Voice Note (${formatRecordTime(elapsedSec)})`);
          setStatusNote('Personal voice recording attached.');
        } catch {
          const localUrl = URL.createObjectURL(blob);
          updateDraft(
            { customVoiceUrl: localUrl, voiceAudioUrl: '', voiceNarrationEnabled: true },
            { step: 5 }
          );
          setAttachedVoiceLabel(`Recorded Voice Note (${formatRecordTime(elapsedSec)} • Local)`);
          setStatusNote('Personal voice recorded locally.');
        } finally {
          setVoiceUploading(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recordStartMsRef.current = Date.now();
      recorder.start();
      setRecording(true);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrorMsg('Microphone permission denied or unsupported in this browser.');
    }
  };

  const handleAttachVoiceFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setErrorMsg('Please choose an audio file under 25 MB.');
      return;
    }
    setErrorMsg('');
    setVoiceUploading(true);
    try {
      const uploaded = await wishoraApi.uploadMedia(file, 'voice');
      updateDraft(
        { customVoiceUrl: uploaded.url, voiceAudioUrl: '', voiceNarrationEnabled: true },
        { step: 5 }
      );
      setAttachedVoiceLabel(file.name);
      setStatusNote('Audio file attached.');
    } catch {
      const localUrl = URL.createObjectURL(file);
      updateDraft(
        { customVoiceUrl: localUrl, voiceAudioUrl: '', voiceNarrationEnabled: true },
        { step: 5 }
      );
      setAttachedVoiceLabel(`${file.name} (Local)`);
      setStatusNote('Audio file attached locally.');
    } finally {
      setVoiceUploading(false);
    }
  };

  const handleRemoveAttachedVoice = () => {
    updateDraft({ customVoiceUrl: '', voiceAudioUrl: '', voiceNarrationEnabled: false }, { step: 5 });
    setAttachedVoiceLabel('');
    setRecordSeconds(0);
  };

  const closeCropModal = () => {
    setCropModalState((prev) => {
      if (prev?.revokeOnClose && prev?.imageSrc?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.imageSrc);
      }
      return null;
    });
  };

  const appendPhotoItem = (uploadedItem, { makeFullPage = false } = {}) => {
    updateDraft((prev) => {
      const nextMedia = [...prev.media, { ...uploadedItem, sortOrder: prev.media.length }];
      if (!makeFullPage) {
        return { ...prev, media: nextMedia };
      }
      const prevCfg = parseThemeConfig(prev.customThemeConfigJson || prev.themeConfigJson);
      const nextCfg = {
        ...prevCfg,
        bgMode: uploadedItem.mediaType === 'VIDEO' ? 'video' : 'photo',
        ...(uploadedItem.mediaType === 'VIDEO'
          ? {
              fullPageVideoUrl: uploadedItem.mediaUrl,
              fullPageVideoPosX: 50,
              fullPageVideoPosY: 50,
              fullPageVideoScale: 1,
            }
          : {
              bgPhotoStyle: 'single',
              fullPagePhotoUrl: uploadedItem.mediaUrl,
              bgPhotoUrls: [uploadedItem.mediaUrl],
              fullPagePhotoFilter: uploadedItem.filterPreset || 'none',
              fullPagePhotoPosX: 50,
              fullPagePhotoPosY: 50,
              fullPagePhotoScale: 1,
            }),
      };
      return {
        ...prev,
        media: nextMedia,
        customThemeConfigJson: JSON.stringify(nextCfg),
      };
    }, { step: 4 });
  };

  const isVideoFile = (file) =>
    Boolean(file?.type?.startsWith('video/')) || /\.(mp4|mov|webm|m4v|3gp|avi)$/i.test(file?.name || '');

  const uploadSinglePhoto = async (file, sortOrder = 0, existingMeta = {}) => {
    const isVideo = isVideoFile(file);
    const folder = isVideo ? 'media-videos' : 'photos';
    const mediaType = isVideo ? 'VIDEO' : 'PHOTO';
    try {
      const asset = await wishoraApi.uploadMedia(file, folder);
      return {
        mediaType,
        mediaUrl: asset.url,
        storageKey: asset.key,
        caption: existingMeta.caption || '',
        sortOrder,
        fileSizeBytes: asset.sizeBytes,
        mimeType: asset.mimeType,
        filterPreset: existingMeta.filterPreset || 'none',
        frameStyle: existingMeta.frameStyle || 'clean',
        stickerTag: existingMeta.stickerTag || '',
      };
    } catch {
      const localUrl = URL.createObjectURL(file);
      return {
        mediaType,
        mediaUrl: localUrl,
        caption: existingMeta.caption || '',
        sortOrder,
        filterPreset: existingMeta.filterPreset || 'none',
        frameStyle: existingMeta.frameStyle || 'clean',
        stickerTag: existingMeta.stickerTag || '',
      };
    }
  };

  const handleUploadBackgroundMedia = async (files, kind = 'PHOTO') => {
    if (!files?.length) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const uploadedItems = [];
      for (const file of files) {
        const uploaded = await uploadSinglePhoto(file, 0);
        uploadedItems.push(uploaded);
      }
      updateDraft((prev) => {
        const prevCfg = parseThemeConfig(prev.customThemeConfigJson || prev.themeConfigJson);
        if (kind === 'VIDEO') {
          const vidUrl = uploadedItems[0].mediaUrl;
          const prevCustomVids = Array.isArray(prevCfg.bgCustomVideos) ? prevCfg.bgCustomVideos : [];
          const nextCustomVids = Array.from(new Set([...prevCustomVids, vidUrl]));
          const nextCfg = {
            ...prevCfg,
            bgMode: 'video',
            bgCustomVideos: nextCustomVids,
            fullPageVideoUrl: vidUrl,
          };
          return { ...prev, customThemeConfigJson: JSON.stringify(nextCfg) };
        }
        const urls = uploadedItems.map((u) => u.mediaUrl);
        const existingCustom = Array.isArray(prevCfg.bgCustomPhotos) ? prevCfg.bgCustomPhotos : [];
        const existingUrls = Array.isArray(prevCfg.bgPhotoUrls) ? prevCfg.bgPhotoUrls : [];
        const mergedCustom = Array.from(new Set([...existingCustom, ...urls]));
        const mergedUrls = Array.from(new Set([...existingUrls, ...urls]));
        const nextStyle =
          uploadedItems.length > 1 && prevCfg.bgPhotoStyle === 'single'
            ? 'collage'
            : prevCfg.bgPhotoStyle || (mergedUrls.length > 1 ? 'collage' : 'single');
        const nextCfg = {
          ...prevCfg,
          bgMode: 'photo',
          bgPhotoStyle: nextStyle,
          bgCustomPhotos: mergedCustom,
          bgPhotoUrls: nextStyle === 'single' ? [urls[0]] : mergedUrls,
          fullPagePhotoUrl: urls[0] || prevCfg.fullPagePhotoUrl || '',
        };
        return { ...prev, customThemeConfigJson: JSON.stringify(nextCfg) };
      }, { step: 4 });
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const rawFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (!rawFiles.length) return;

    const remainingSlots = MAX_PHOTOS_PER_GREETING - draft.media.length;
    if (remainingSlots <= 0) {
      setErrorMsg(`Maximum ${MAX_PHOTOS_PER_GREETING} media items allowed per greeting. Remove one to add another.`);
      return;
    }

    const files = rawFiles.slice(0, remainingSlots);
    if (rawFiles.length > remainingSlots) {
      setStatusNote(`Added ${files.length} item(s) to stay within the ${MAX_PHOTOS_PER_GREETING}-item limit.`);
    }

    if (files.length === 1 && !isVideoFile(files[0])) {
      const file = files[0];
      const previewUrl = URL.createObjectURL(file);
      setErrorMsg('');
      setCropModalState({
        mode: 'new',
        file,
        imageSrc: previewUrl,
        fileName: file.name,
        filterPreset: 'none',
        revokeOnClose: true,
      });
      return;
    }

    setUploading(true);
    setErrorMsg('');
    try {
      const uploadedItems = [];
      for (const file of files) {
        const item = await uploadSinglePhoto(file, draft.media.length + uploadedItems.length);
        uploadedItems.push(item);
      }
      updateDraft((prev) => ({ ...prev, media: [...prev.media, ...uploadedItems] }), { step: 4 });
    } finally {
      setUploading(false);
    }
  };

  const handleApplyCrop = async (croppedFile, { makeFullPage = false } = {}) => {
    if (!cropModalState) return;
    setUploading(true);
    setErrorMsg('');
    try {
      if (cropModalState.mode === 'new') {
        const uploaded = await uploadSinglePhoto(croppedFile, draft.media.length);
        appendPhotoItem(uploaded, { makeFullPage });
      } else if (cropModalState.mode === 'bg') {
        const oldUrl = cropModalState.imageSrc;
        const uploaded = await uploadSinglePhoto(croppedFile, 0);
        updateDraft((prev) => {
          const prevCfg = parseThemeConfig(prev.customThemeConfigJson || prev.themeConfigJson);
          const nextCustom = (Array.isArray(prevCfg.bgCustomPhotos) ? prevCfg.bgCustomPhotos : []).map((u) =>
            u === oldUrl ? uploaded.mediaUrl : u
          );
          if (!nextCustom.includes(uploaded.mediaUrl)) {
            nextCustom.push(uploaded.mediaUrl);
          }
          const nextBgUrls = (Array.isArray(prevCfg.bgPhotoUrls) ? prevCfg.bgPhotoUrls : []).map((u) =>
            u === oldUrl ? uploaded.mediaUrl : u
          );
          const nextFitMap = { ...(prevCfg.photoFitMap || {}), [uploaded.mediaUrl]: 'contain' };
          const nextCfg = {
            ...prevCfg,
            bgMode: 'photo',
            bgCustomPhotos: nextCustom,
            bgPhotoUrls: nextBgUrls.length > 0 ? nextBgUrls : [uploaded.mediaUrl],
            fullPagePhotoUrl: uploaded.mediaUrl,
            fullPagePhotoFit: 'smart',
            fullPagePhotoPosX: 50,
            fullPagePhotoPosY: 50,
            fullPagePhotoScale: 1,
            photoFitMap: nextFitMap,
          };
          return { ...prev, customThemeConfigJson: JSON.stringify(nextCfg) };
        }, { step: 4 });
      } else {
        const idx = cropModalState.index;
        const existing = draft.media[idx];
        if (existing) {
          const updatedItem = await uploadSinglePhoto(croppedFile, idx, existing);
          updateDraft((prev) => {
            const nextMedia = [...prev.media];
            const prevItem = nextMedia[idx];
            nextMedia[idx] = updatedItem;
            const prevCfg = parseThemeConfig(prev.customThemeConfigJson || prev.themeConfigJson);
            const wasFullPage = prevItem && prevCfg.fullPagePhotoUrl === prevItem.mediaUrl;
            const existingBgUrls = Array.isArray(prevCfg.bgPhotoUrls) ? prevCfg.bgPhotoUrls : [];
            const inBgList = prevItem && existingBgUrls.includes(prevItem.mediaUrl);
            // Always fit the freshly cropped photo uncropped with blurred remaining fill
            const nextFitMap = { ...(prevCfg.photoFitMap || {}) };
            if (prevItem?.mediaUrl) delete nextFitMap[prevItem.mediaUrl];
            nextFitMap[updatedItem.mediaUrl] = 'contain';
            const nextBgUrls = inBgList
              ? existingBgUrls.map((u) => (u === prevItem.mediaUrl ? updatedItem.mediaUrl : u))
              : makeFullPage
              ? [updatedItem.mediaUrl]
              : existingBgUrls;
            const nextCfg = {
              ...prevCfg,
              photoFitMap: nextFitMap,
              ...(makeFullPage ? { bgMode: 'photo', bgPhotoStyle: 'single', fullPagePhotoFit: 'smart', fullPagePhotoPosX: 50, fullPagePhotoPosY: 50, fullPagePhotoScale: 1 } : {}),
              fullPagePhotoUrl: makeFullPage || wasFullPage ? updatedItem.mediaUrl : prevCfg.fullPagePhotoUrl,
              bgPhotoUrls: nextBgUrls,
              ...(makeFullPage || wasFullPage ? { fullPagePhotoFilter: updatedItem.filterPreset || 'none' } : {}),
            };
            return {
              ...prev,
              media: nextMedia,
              customThemeConfigJson: JSON.stringify(nextCfg),
            };
          }, { step: 4 });
        }
      }
      closeCropModal();
    } finally {
      setUploading(false);
    }
  };

  const handleUseOriginalFullUpload = async () => {
    if (!cropModalState?.file) {
      closeCropModal();
      return;
    }
    setUploading(true);
    setErrorMsg('');
    try {
      const uploaded = await uploadSinglePhoto(cropModalState.file, draft.media.length);
      appendPhotoItem(uploaded, { makeFullPage: false });
      closeCropModal();
    } finally {
      setUploading(false);
    }
  };

  const togglePhotoAsFullPage = (item) => {
    if (item.mediaType === 'VIDEO') {
      const isActiveVideo = effectiveCfg.bgMode === 'video' && effectiveCfg.fullPageVideoUrl === item.mediaUrl;
      patchStudioConfig(
        isActiveVideo
          ? { bgMode: 'default', fullPageVideoUrl: '' }
          : {
              bgMode: 'video',
              fullPageVideoUrl: item.mediaUrl,
              fullPageVideoPosX: effectiveCfg.fullPageVideoPosX ?? 50,
              fullPageVideoPosY: effectiveCfg.fullPageVideoPosY ?? 50,
              fullPageVideoScale: effectiveCfg.fullPageVideoScale ?? 1,
            },
        4
      );
      return;
    }

    const bgUrls = Array.isArray(effectiveCfg.bgPhotoUrls) ? effectiveCfg.bgPhotoUrls : [];
    const multiBgMode =
      effectiveCfg.bgMode === 'photo' &&
      (effectiveCfg.bgPhotoStyle === 'collage' || effectiveCfg.bgPhotoStyle === 'slideshow');

    if (multiBgMode) {
      const exists = bgUrls.includes(item.mediaUrl);
      const nextUrls = exists ? bgUrls.filter((u) => u !== item.mediaUrl) : [...bgUrls, item.mediaUrl];
      patchStudioConfig(
        {
          bgMode: nextUrls.length > 0 ? 'photo' : 'default',
          bgPhotoUrls: nextUrls,
          fullPagePhotoUrl: nextUrls[0] || '',
        },
        4
      );
      return;
    }

    const isActive = effectiveCfg.bgMode === 'photo' && effectiveCfg.fullPagePhotoUrl === item.mediaUrl;
    patchStudioConfig(
      isActive
        ? { bgMode: 'default', fullPagePhotoUrl: '', bgPhotoUrls: [] }
        : {
            bgMode: 'photo',
            bgPhotoStyle: 'single',
            fullPagePhotoUrl: item.mediaUrl,
            bgPhotoUrls: [item.mediaUrl],
            fullPagePhotoFilter: item.filterPreset || 'none',
            fullPagePhotoPosX: effectiveCfg.fullPagePhotoPosX ?? 50,
            fullPagePhotoPosY: effectiveCfg.fullPagePhotoPosY ?? 50,
            fullPagePhotoScale: effectiveCfg.fullPagePhotoScale ?? 1,
          },
      4
    );
  };

  const movePhoto = (idx, dir) => {
    const next = [...draft.media];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    updateDraft({ media: next.map((m, i) => ({ ...m, sortOrder: i })) }, { step: 4 });
  };

  const toggleSticker = (label) => {
    const next = stickers.includes(label)
      ? stickers.filter((s) => s !== label)
      : [...stickers, label];
    updateDraft({ stickersJson: JSON.stringify(next) }, { step: 3 });
  };

  const addCustomSticker = () => {
    const trimmed = customSticker.trim();
    if (!trimmed) return;
    if (!stickers.includes(trimmed)) {
      updateDraft({ stickersJson: JSON.stringify([...stickers, trimmed]) }, { step: 3 });
    }
    setCustomSticker('');
  };

  const addChapter = () => {
    if (!newChapter.title.trim() || !newChapter.note.trim()) return;
    const next = [...chapters, { ...newChapter }];
    updateDraft({ chaptersJson: JSON.stringify(next) }, { step: 2 });
    setNewChapter({ title: '', date: '', note: '' });
  };

  const removeChapter = (idx) => {
    const next = chapters.filter((_, i) => i !== idx);
    updateDraft({ chaptersJson: JSON.stringify(next) }, { step: 2 });
  };

  const saveAndPublish = async (asDraftOnly = false) => {
    if (!draft.occasionName?.trim() || !draft.recipientName.trim() || !draft.senderName.trim()) {
      setStep(2);
      setErrorMsg('Please enter Occasion, Recipient Name, and Your Name (Step 2) before publishing.');
      return;
    }
    if (!draft.message.trim()) {
      setStep(2);
      setErrorMsg('Please write or AI-generate a greeting message (Step 2) before publishing.');
      return;
    }
    const timingNow = computeTimingSummary(draft, new Date());
    if (timingNow.invalidCloseBeforeOpen) {
      setStep(2);
      setErrorMsg('Close Date & Time must be after Link Opening Date & Time (Step 2).');
      return;
    }
    setPublishing(true);
    setErrorMsg('');
    try {
      const payload = {
        occasionId: draft.occasionId || 1,
        themeId: draft.themeId || 1,
        musicId: draft.musicId || null,
        recipientName: draft.recipientName,
        senderName: draft.senderName,
        relationship: draft.relationship,
        tone: draft.tone,
        language: draft.language,
        emotion: draft.emotion,
        message: draft.message,
        secretMessage: draft.secretMessage || null,
        surpriseRevealType: draft.surpriseRevealType,
        experienceType: draft.experienceType,
        voiceNarrationEnabled: Boolean(
          draft.customVoiceUrl || (draft.voiceAudioUrl && !draft.voiceAudioUrl.includes('-dev-chime'))
        ),
        voiceId: draft.voiceId,
        voiceAudioUrl: draft.voiceAudioUrl || null,
        customVoiceUrl: draft.customVoiceUrl || null,
        videoResolution: draft.videoResolution,
        videoAspectRatio: draft.videoAspectRatio,
        durationSeconds: Number(draft.durationSeconds) || 30,
        scheduledAt: draft.scheduledAt ? new Date(draft.scheduledAt).toISOString() : null,
        media: draft.media,
        customThemeConfigJson: draft.customThemeConfigJson || null,
        chaptersJson: draft.chaptersJson || null,
        stickersJson: draft.stickersJson || null,
        eventConfigJson: draft.eventConfigJson || null,
        giftConfigJson: draft.giftConfigJson || null,
        customMusicUrl: draft.customMusicUrl || null,
        customMusicTitle: draft.customMusicTitle || null,
        musicStartSec: Number(draft.musicStartSec) || 0,
        musicDurationSec: draft.musicDurationSec != null ? Number(draft.musicDurationSec) : 30,
        customOccasionName: (draft.customOccasionName || draft.occasionName || '').trim() || null,
      };

      const saved = draft.id
        ? await wishoraApi.updateGreeting(draft.id, payload)
        : await wishoraApi.createGreeting(payload);

      updateDraft({ id: saved.id }, { step: 5 });

      if (asDraftOnly) {
        setDraftSaved(true);
        setTimeout(() => setDraftSaved(false), 2500);
        return;
      }

      if (draft.experienceType === 'CINEMATIC') {
        const job = await wishoraApi.generateVideo({
          greetingId: saved.id,
          resolution: draft.videoResolution,
          aspectRatio: draft.videoAspectRatio,
          durationSeconds: Number(draft.durationSeconds) || 30,
        });
        setVideoJob(job);
        pollJob(job.jobUuid);
      }

      if (!asDraftOnly && linkPasswordEnabled && !linkPassword.trim()) {
        setErrorMsg('Please enter a link password, or switch Password Protection to Disable for an open link.');
        setPublishing(false);
        return;
      }

      const published = await wishoraApi.publishGreeting(saved.id, {
        isPublic: true,
        password: linkPasswordEnabled ? linkPassword.trim() : '',
        expiresAt: timingNow.expiresAt ? timingNow.expiresAt.toISOString() : null,
        expireAfterOpenMinutes: timingNow.expireAfterOpenMinutes || null,
        customSlug: customSlug.trim() || null,
      });
      setPublishedGreeting(published);
      resetDraft();
      clearLocalEditorState({ keepPublishedModal: true });
      if (published?.sharedLink?.slug) {
        try {
          const existing = JSON.parse(localStorage.getItem('wishora_recent_links') || '[]');
          const entry = {
            id: published.id,
            slug: published.sharedLink.slug,
            recipientName: published.recipientName,
            senderName: published.senderName,
            occasionName: published.occasionName,
            themeName: published.themeName,
            createdAt: new Date().toISOString(),
          };
          const updated = [entry, ...existing.filter((x) => x.slug !== entry.slug)].slice(0, 20);
          localStorage.setItem('wishora_recent_links', JSON.stringify(updated));
        } catch {
          // ignore localStorage errors
        }
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to save or publish greeting.');
    } finally {
      setPublishing(false);
    }
  };

  const pollJob = (jobUuid) => {
    const interval = setInterval(async () => {
      try {
        const latest = await wishoraApi.getVideoJob(jobUuid);
        setVideoJob(latest);
        if (latest.status === 'COMPLETED' || latest.status === 'FAILED') {
          clearInterval(interval);
        }
      } catch {
        clearInterval(interval);
      }
    }, 1000);
  };

  const previewGreetingData = {
    ...draft,
    musicAudioUrl: draft.customMusicUrl || draft.musicAudioUrl,
    musicTitle: draft.customMusicUrl ? (draft.customMusicTitle || 'Custom Soundtrack') : draft.musicTitle,
    themeConfigJson: effectiveThemeConfigJson,
  };
  const activePreviewCfg = parseThemeConfig(effectiveThemeConfigJson);

  const handleMobileBubbleClick = (targetId) => {
    if (targetId === step) return;
    if (targetId === step + 1 && targetId > maxUnlockedStep) {
      handleContinueStep();
      return;
    }
    goToStep(targetId);
  };

  return (
    <div className="space-y-4 md:space-y-0 pb-28 md:pb-0">
      {/* Mobile Compact Header */}
      <div className="md:hidden flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-3.5 py-2.5 backdrop-blur-md">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
              Step {step} / 5
            </span>
            <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {draft.themeName || 'General Theme'}
            </span>
          </div>
          <h1 className="mt-0.5 truncate font-serif text-lg font-bold">
            {STEPS[step - 1]?.label}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setMobilePreviewOpen(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-2 text-xs font-bold text-amber-600 dark:text-amber-300"
        >
          <Eye className="h-3.5 w-3.5" /> Preview
        </button>
      </div>

      {/* Split Workspace: Scrollable Left Controls + Fixed Right Live Stage (Desktop Steps 1-5) */}
      <div className="grid gap-4 lg:gap-6 md:grid-cols-12 items-start wishora-studio-workspace">
        <div className="md:col-span-6 flex flex-col min-h-0 wishora-studio-col">
          <div className="hidden md:flex flex-col shrink-0 pb-2.5 gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="rounded-full border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-500 shrink-0">
                  Studio
                </span>
                <h1 className="truncate font-serif text-lg xl:text-xl font-bold">
                  Design &amp; Personalise Your Experience
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-500 dark:text-emerald-300">
                  <Check className="h-2.5 w-2.5" /> {draft.id && draftSaved ? 'Saved' : 'Auto-Saved'}
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/15 bg-white/50 dark:bg-white/[0.04] p-0.5">
                  <button
                    type="button"
                    onClick={() => toggleStudioMode('simple')}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                      studioMode === 'simple'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-500 dark:text-slate-300 hover:text-white'
                    }`}
                  >
                    Quick
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStudioMode('pro')}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                      studioMode === 'pro'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-500 dark:text-slate-300 hover:text-white'
                    }`}
                  >
                    Pro
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {STEPS.map((s) => {
                const Icon = s.icon;
                const active = step === s.id;
                const changed = Boolean(draft.changedSteps?.[s.id]);
                const locked = s.id > maxUnlockedStep;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToStep(s.id)}
                    title={
                      locked
                        ? `Step ${s.id}: ${s.label} — Complete Step ${maxUnlockedStep} first`
                        : changed
                        ? `Step ${s.id}: ${s.label} (Customized)`
                        : `Step ${s.id}: ${s.label}`
                    }
                    className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 text-center transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/15 text-amber-500 dark:text-amber-300 shadow-glow'
                        : changed
                        ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                        : locked
                        ? 'border-slate-200/60 dark:border-white/5 bg-slate-100/40 dark:bg-white/[0.015] text-slate-400 opacity-55 cursor-not-allowed'
                        : 'border-slate-300/70 dark:border-white/15 bg-white/60 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 hover:border-amber-400/40'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      {locked ? (
                        <Lock className="h-3 w-3 shrink-0" />
                      ) : changed ? (
                        <Check className="h-3 w-3 shrink-0" />
                      ) : (
                        <Icon className="h-3 w-3 shrink-0" />
                      )}
                      <span className="text-[10px] font-bold opacity-85">{s.id}</span>
                    </div>
                    <span className="hidden sm:block w-full truncate text-[10px] font-semibold leading-tight mt-0.5">
                      {s.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <div className="mb-2.5 shrink-0 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-500 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <div
            ref={leftPanelScrollRef}
            className="glass-panel rounded-3xl p-4 sm:p-5 lg:p-6 md:flex-1 md:min-h-0 md:overflow-y-auto studio-scrollbar"
          >
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold">Choose a Celebration Template</h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Drag templates left or right in either direction. Works generally for every celebration — you can customize colors &amp; 3D style next.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(draft.id || draft.recipientName || draft.senderName || draft.message || draft.media?.length > 0 || draft.customMusicUrl || draft.customVoiceUrl) && (
                    confirmResetDraft ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmResetDraft(false);
                            const baseOcc = occasions.find((o) => Number(o.id) === Number(draft.occasionId));
                            resetDraftWith({
                              occasionId: draft.occasionId,
                              occasionSlug: baseOcc?.slug || draft.occasionSlug,
                              occasionName: baseOcc?.name || draft.occasionName,
                              customOccasionName: '',
                              themeId: draft.themeId,
                              themeName: draft.themeName,
                              themeConfigJson: draft.themeConfigJson,
                            }, { step: 1, unlockStep: 2 });
                            clearLocalEditorState();
                          }}
                          className="rounded-xl bg-rose-500 px-3 py-2 text-xs font-bold text-white hover:bg-rose-600"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetDraft(false)}
                          className="rounded-xl border border-slate-200 dark:border-white/15 px-2.5 py-2 text-xs font-semibold hover:bg-white/10"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmResetDraft(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Start Over
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    disabled={aiDesignLoading}
                    onClick={handleAiAutoStyle}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white shadow-glow disabled:opacity-60"
                  >
                    {aiDesignLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                    AI Auto-Style Everything
                  </button>
                </div>
              </div>

              <TemplateCoverflowCarousel
                themes={allThemes.length > 0 ? allThemes : occasionThemes}
                occasions={occasions}
                selectedThemeId={draft.themeId}
                onSelectTheme={handleSelectThemeInStudio}
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold">Occasion Details, Message &amp; Link Timing</h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Template: <strong className="text-amber-400">{draft.themeName || 'Custom'}</strong> • Personalise who it&apos;s for and when the link opens or closes.
                  </p>
                </div>
                <select
                  value={draft.tone}
                  onChange={(e) => updateDraft({ tone: e.target.value }, { step: 2 })}
                  className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                >
                  {TONES.map((t) => (
                    <option key={t} value={t}>Tone: {t}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="step2-occasion-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Occasion Name *
                  </label>
                  <div className="relative">
                    <input
                      id="step2-occasion-input"
                      ref={step2OccasionInputRef}
                      list="step2-occasion-options"
                      value={draft.occasionName}
                      onChange={(e) => handleOccasionInputChange(e.target.value)}
                      placeholder="e.g., Birthday, Anniversary, Housewarming, Graduation, Farewell"
                      className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 pr-10 text-sm focus:border-amber-400 focus:outline-none"
                    />
                    {draft.occasionName && (
                      <button
                        type="button"
                        aria-label="Clear occasion"
                        onClick={() => {
                          handleOccasionInputChange('');
                          step2OccasionInputRef.current?.focus();
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <datalist id="step2-occasion-options">
                    {occasions.map((occ) => (
                      <option key={occ.id} value={occ.name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Recipient Name *
                  </label>
                  <input
                    value={draft.recipientName}
                    onChange={(e) => updateDraft({ recipientName: e.target.value }, { step: 2 })}
                    placeholder="e.g., Rahul, Amma, Ananya"
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Your Name (Sender) *
                  </label>
                  <input
                    value={draft.senderName}
                    onChange={(e) => updateDraft({ senderName: e.target.value }, { step: 2 })}
                    placeholder="e.g., Aarav"
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Relationship
                  </label>
                  <input
                    value={draft.relationship}
                    onChange={(e) => updateDraft({ relationship: e.target.value }, { step: 2 })}
                    placeholder="Best Friend, Mother, Partner, Colleague"
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Language
                  </label>
                  <select
                    value={draft.language}
                    onChange={(e) => {
                      updateDraft({ language: e.target.value }, { step: 2 });
                    }}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>{lang}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Emotion Goal
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {EMOTION_OPTIONS.map((em) => (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => updateDraft({ emotion: em.id }, { step: 2 })}
                      className={`rounded-2xl border p-2.5 text-left transition ${
                        draft.emotion === em.id
                          ? 'border-amber-400 bg-amber-400/15'
                          : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                      }`}
                    >
                      <div className="text-lg">{em.emoji}</div>
                      <div className="mt-1 text-[11px] font-semibold leading-tight">{em.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Writer */}
              <div className="space-y-3 border-t border-slate-200 dark:border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Your Greeting Message *
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={() => handleAiMessage('generate')}
                      className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 px-3 py-1.5 text-[11px] font-semibold text-white shadow-glow disabled:opacity-60"
                    >
                      {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
                      Generate AI Wish
                    </button>
                    <button
                      type="button"
                      disabled={aiLoading || !draft.message}
                      onClick={() => handleAiMessage('rewrite')}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/15 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-white/10 disabled:opacity-50"
                    >
                      <RefreshCw className="h-3 w-3" /> Rewrite
                    </button>
                    <button
                      type="button"
                      disabled={aiLoading || !draft.message}
                      onClick={() => handleAiMessage('translate')}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/15 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-white/10 disabled:opacity-50"
                    >
                      <Languages className="h-3 w-3" /> {draft.language}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <textarea
                    rows={4}
                    value={draft.message}
                    onChange={(e) => updateDraft({ message: e.target.value }, { step: 2 })}
                    placeholder={`Write a memorable ${draft.occasionName || 'celebration'} message for ${draft.recipientName || 'them'}...`}
                    className="w-full rounded-2xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 p-3.5 text-sm leading-relaxed focus:border-amber-400 focus:outline-none"
                  />
                  {(() => {
                    const words = draft.message.trim() ? draft.message.trim().split(/\s+/).length : 0;
                    const readSec = Math.max(5, Math.round(words / 2.4));
                    return (
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
                        <span>{words} words • {draft.message.length} chars</span>
                        {words > 0 && <span>~{readSec}s read time</span>}
                      </div>
                    );
                  })()}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Optional Secret P.S. Message (Recipient taps to unlock)
                  </label>
                  <input
                    value={draft.secretMessage}
                    onChange={(e) => updateDraft({ secretMessage: e.target.value }, { step: 2 })}
                    placeholder="e.g., Check your bag for a handwritten letter tonight!"
                    className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-4 py-2 text-sm focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {/* Collapsible Memory Chapters */}
                <div className="rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowStep4Chapters((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-500">
                      <BookOpen className="h-3.5 w-3.5" /> Optional: Memory Chapters ({chapters.length})
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-amber-400 transition-transform ${
                        showStep4Chapters || chapters.length > 0 ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {(showStep4Chapters || chapters.length > 0) && (
                    <div className="space-y-3 border-t border-slate-200 dark:border-white/10 p-4">
                      <div className="grid gap-2 sm:grid-cols-3">
                        <input
                          value={newChapter.title}
                          onChange={(e) => setNewChapter({ ...newChapter, title: e.target.value })}
                          placeholder="Chapter title (e.g., First Roadtrip)"
                          className="rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
                        />
                        <input
                          value={newChapter.date}
                          onChange={(e) => setNewChapter({ ...newChapter, date: e.target.value })}
                          placeholder="Year / Date (e.g., 2022)"
                          className="rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={addChapter}
                          className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Chapter
                        </button>
                      </div>
                      <input
                        value={newChapter.note}
                        onChange={(e) => setNewChapter({ ...newChapter, note: e.target.value })}
                        placeholder="Short memory story for this chapter..."
                        className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
                      />

                      {chapters.length > 0 && (
                        <div className="space-y-2 pt-1">
                          {chapters.map((ch, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/15 px-3 py-2 text-xs">
                              <div>
                                <span className="font-semibold text-amber-400">{ch.date ? `${ch.date} • ` : ''}</span>
                                <span className="font-semibold">{ch.title}:</span>{' '}
                                <span className="opacity-80">{ch.note}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeChapter(idx)}
                                className="text-rose-400 hover:text-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Real-Time Open, Close Duration & Post-Open Expiry */}
              <LinkTimingPanel draft={draft} updateDraft={updateDraft} stepNumber={2} />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <ThemeDesignerPanel
                baseConfigJson={draft.themeConfigJson}
                customConfigJson={draft.customThemeConfigJson}
                onChangeCustomConfig={(json) => updateDraft({ customThemeConfigJson: json }, { step: 3 })}
                easyMode={studioMode === 'simple'}
                occasionSlug={draft.occasionSlug}
                onReset={() => {
                  updateDraft({ customThemeConfigJson: '' });
                  markStepChanged(3, false);
                  setStatusNote('Reset visual styling back to the selected template defaults.');
                }}
              />

              {/* Surprise Opening Ritual */}
              <div className="space-y-4 border-t border-slate-200 dark:border-white/10 pt-5">
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-amber-500">
                        Surprise Opening Ritual (Interactive Lighting &amp; Physics)
                      </label>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tap a ritual to pick it, then test how the page lights up live in the preview.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewRevealMode(true);
                        setPreviewResetKey((k) => k + 1);
                      }}
                      className="rounded-full border border-amber-400/45 bg-amber-400/15 px-3 py-1 text-[11px] font-bold text-amber-500 dark:text-amber-300 hover:bg-amber-400/25"
                    >
                      Test Live →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {REVEAL_TYPES.map((rev) => {
                      const RevIcon = REVEAL_ICON_MAP[rev.id] || Sparkles;
                      const active = draft.surpriseRevealType === rev.id;
                      return (
                        <button
                          key={rev.id}
                          type="button"
                          onClick={() => {
                            updateDraft({ surpriseRevealType: rev.id }, { step: 3 });
                            setPreviewRevealMode(true);
                            setPreviewResetKey((k) => k + 1);
                          }}
                          className={`rounded-2xl border p-3 text-left transition ${
                            active
                              ? 'border-amber-400 bg-amber-400/15 ring-1 ring-amber-400/40'
                              : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-amber-400'}`}>
                              <RevIcon className="h-3.5 w-3.5" />
                            </span>
                            <p className="text-xs font-semibold leading-tight">{rev.label}</p>
                          </div>
                          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">{rev.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Celebration Sticker Badges (Collapsible) */}
                <div className="rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowStep3Badges((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Optional: Hero Sticker Badges ({stickers.length} added)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Add playful badges like &ldquo;Happy 25th!&rdquo; or &ldquo;Best Ever&rdquo; above the title
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-amber-400 transition-transform ${
                        showStep3Badges || stickers.length > 0 ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {(showStep3Badges || stickers.length > 0) && (
                    <div className="space-y-3 border-t border-slate-200 dark:border-white/10 p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {STICKER_PRESETS.map((st) => {
                          const active = stickers.includes(st);
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => toggleSticker(st)}
                              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                active
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'border border-slate-200 dark:border-white/15 hover:border-amber-400/50'
                              }`}
                            >
                              {active ? '✓ ' : '+ '}
                              {st}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={customSticker}
                          onChange={(e) => setCustomSticker(e.target.value)}
                          placeholder="Add custom badge (e.g., Happy 25th!)"
                          className="flex-1 rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={addCustomSticker}
                          className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-white px-3 py-2 text-xs font-semibold text-white dark:text-slate-950"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Badge
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold">Photos, Videos &amp; Visibility</h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Upload up to {MAX_PHOTOS_PER_GREETING} photos or videos, choose how cards display, or set a custom photo/video background.
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${
                    draft.media.length >= MAX_PHOTOS_PER_GREETING
                      ? 'border-amber-400 bg-amber-400/20 text-amber-400'
                      : 'border-slate-200 dark:border-white/15'
                  }`}
                >
                  {draft.media.length} / {MAX_PHOTOS_PER_GREETING} Items
                </span>
              </div>

              {/* Step 4 Focused Sub-Tabs */}
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-black/5 dark:bg-white/[0.03] p-1">
                {[
                  { id: 'memories', label: `Memory Cards (${draft.media.length})`, jump: 'memories' },
                  { id: 'background', label: 'Page Background', jump: 'hero' },
                  { id: 'layout', label: 'Visibility & Layout', jump: 'memories' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setPhotoStudioTab(tab.id);
                      if (tab.jump === 'hero') scrollPreviewTo('hero');
                      else if (tab.id === 'layout' && draft.media.length > 0) scrollPreviewTo('memories');
                    }}
                    className={`rounded-xl px-2.5 py-2 text-[11px] sm:text-xs font-semibold transition text-center truncate ${
                      photoStudioTab === tab.id
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {photoStudioTab === 'layout' && (
                <div className="space-y-4 rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                      1. How Memory Photos &amp; Videos Appear
                    </label>
                    {draft.media.length > 0 && (
                      <button
                        type="button"
                        onClick={() => scrollPreviewTo('memories')}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-[10px] font-bold text-amber-500 dark:text-amber-300 hover:bg-amber-400/25"
                      >
                        <Eye className="h-3 w-3" /> Jump Preview to Gallery ↓
                      </button>
                    )}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {PHOTO_LAYOUT_THEMES.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => {
                          patchStudioConfig({ photoLayout: pl.id }, 4);
                          if (draft.media.length > 0) scrollPreviewTo('memories');
                        }}
                        className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                          effectiveCfg.photoLayout === pl.id
                            ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                            : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                        }`}
                      >
                        <PhotoLayoutWireframe layoutId={pl.id} />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{pl.label}</div>
                          <div className="mt-0.5 text-[10px] opacity-75 leading-snug line-clamp-2">{pl.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-amber-500">
                      2. Photo Visibility / Framing
                    </label>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {PHOTO_FIT_OPTIONS.map((pf) => (
                        <button
                          key={pf.id}
                          type="button"
                          onClick={() => patchStudioConfig({ photoFit: pf.id }, 4)}
                          className={`rounded-xl border p-2.5 text-left transition ${
                            (effectiveCfg.photoFit || 'contain') === pf.id
                              ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                              : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                          }`}
                        >
                          <div className="text-xs font-semibold">{pf.label}</div>
                          <div className="mt-0.5 text-[10px] opacity-75 leading-snug">{pf.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-amber-500">
                      3. Photo Scroll &amp; Hover Motion
                    </label>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {PHOTO_MOTION_OPTIONS.map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => patchStudioConfig({ photoMotion: pm.id }, 4)}
                          className={`rounded-xl border p-2.5 text-left transition ${
                            effectiveCfg.photoMotion === pm.id
                              ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                              : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                          }`}
                        >
                          <div className="text-xs font-semibold">{pm.label}</div>
                          <div className="mt-0.5 text-[10px] opacity-75 leading-snug">{pm.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Motion Tempo
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {PHOTO_MOTION_SPEEDS.map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => patchStudioConfig({ photoMotionSpeed: sp.id }, 4)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            (effectiveCfg.photoMotionSpeed || 'normal') === sp.id
                              ? 'border-amber-400 bg-amber-400/15 text-amber-400'
                              : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {photoStudioTab === 'background' && (
                <FullPagePhotoDragStudio
                  media={draft.media}
                  effectiveCfg={effectiveCfg}
                  patchStudioConfig={(patch) => patchStudioConfig(patch, 4)}
                  onUploadBackgroundMedia={handleUploadBackgroundMedia}
                  onCropBackgroundPhoto={(url) =>
                    setCropModalState({
                      mode: 'bg',
                      imageSrc: url,
                      fileName: 'background-photo.jpg',
                      filterPreset: effectiveCfg.fullPagePhotoFilter || 'none',
                    })
                  }
                  uploading={uploading}
                  accentColor={effectiveCfg.accent}
                />
              )}

              {photoStudioTab === 'memories' && (
                <div className="space-y-4">
                  {captionIdeas.length > 0 && (
                    <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs space-y-1">
                      <p className="font-semibold text-amber-400">AI Suggested Photo Captions:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {captionIdeas.map((cap, idx) => (
                          <span key={idx} className="rounded-full bg-black/25 px-2.5 py-0.5 text-white">
                            &ldquo;{cap}&rdquo;
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <label
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                      draft.media.length >= MAX_PHOTOS_PER_GREETING
                        ? 'cursor-not-allowed border-slate-200 dark:border-white/10 opacity-60'
                        : 'cursor-pointer border-slate-300 dark:border-white/20 hover:border-amber-400'
                    }`}
                  >
                    <Upload className="h-7 w-7 text-amber-400" />
                    <span className="mt-2 text-sm font-semibold">
                      {uploading
                        ? 'Uploading photos/videos...'
                        : draft.media.length >= MAX_PHOTOS_PER_GREETING
                        ? `Limit reached (${MAX_PHOTOS_PER_GREETING} / ${MAX_PHOTOS_PER_GREETING} items) — remove one below to replace`
                        : `Click to upload photos or videos (${MAX_PHOTOS_PER_GREETING - draft.media.length} more available)`}
                    </span>
                    <span className="mt-1 text-xs text-slate-500">JPG, PNG, WebP, MP4, MOV, WebM, M4V, 3GP • Up to 25MB each</span>
                    <input
                      type="file"
                      accept="image/*,video/*,.mp4,.mov,.webm,.m4v,.3gp"
                      multiple
                      disabled={draft.media.length >= MAX_PHOTOS_PER_GREETING}
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>

              {draft.media.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {draft.media.map((item, idx) => {
                    const filterCss = PHOTO_FILTERS.find((f) => f.id === item.filterPreset)?.css || 'none';
                    const isVideo = item.mediaType === 'VIDEO';
                    const multiBgActive =
                      effectiveCfg.bgMode === 'photo' &&
                      (effectiveCfg.bgPhotoStyle === 'collage' || effectiveCfg.bgPhotoStyle === 'slideshow');
                    const isFullPage = isVideo
                      ? effectiveCfg.bgMode === 'video' && effectiveCfg.fullPageVideoUrl === item.mediaUrl
                      : effectiveCfg.bgMode === 'photo' &&
                        (multiBgActive
                          ? Array.isArray(effectiveCfg.bgPhotoUrls) && effectiveCfg.bgPhotoUrls.includes(item.mediaUrl)
                          : effectiveCfg.fullPagePhotoUrl === item.mediaUrl);
                    return (
                      <div key={idx} className={`rounded-2xl border overflow-hidden bg-black/20 ${isFullPage ? 'border-amber-400 ring-1 ring-amber-400/50' : 'border-slate-200 dark:border-white/10'}`}>
                        <div className="relative group bg-black/50 overflow-hidden">
                          {isVideo ? (
                            <>
                              <video
                                src={resolveMediaUrl(item.mediaUrl)}
                                muted
                                loop
                                autoPlay
                                playsInline
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                                style={{ filter: filterCss }}
                              />
                              <video
                                src={resolveMediaUrl(item.mediaUrl)}
                                muted
                                loop
                                autoPlay
                                playsInline
                                controls
                                className={`relative z-[1] h-48 w-full ${
                                  resolvePhotoFitMode(effectiveCfg, item.mediaUrl) === 'cover'
                                    ? 'object-cover'
                                    : 'object-contain'
                                }`}
                                style={{ filter: filterCss }}
                              />
                            </>
                          ) : (
                            <>
                              <img
                                src={resolveMediaUrl(item.mediaUrl)}
                                alt=""
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-75"
                                style={{ filter: filterCss }}
                              />
                              <img
                                src={resolveMediaUrl(item.mediaUrl)}
                                alt={`Memory ${idx + 1}`}
                                onClick={() =>
                                  setCropModalState({
                                    mode: 'edit',
                                    index: idx,
                                    imageSrc: item.mediaUrl,
                                    fileName: `memory-${idx + 1}.jpg`,
                                    filterPreset: item.filterPreset || 'none',
                                  })
                                }
                                className={`relative z-[1] h-48 w-full cursor-pointer ${
                                  resolvePhotoFitMode(effectiveCfg, item.mediaUrl) === 'cover'
                                    ? 'object-cover'
                                    : 'object-contain'
                                }`}
                                style={{ filter: filterCss }}
                                title="Click to crop or adjust fit"
                              />
                            </>
                          )}
                          <div className="absolute left-2 top-2 z-10 flex gap-1">
                            <span className="rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold uppercase text-white backdrop-blur-md">
                              {isVideo ? 'VIDEO' : 'PHOTO'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const currentFit = resolvePhotoFitMode(effectiveCfg, item.mediaUrl);
                                const nextFit = currentFit === 'cover' ? 'contain' : 'cover';
                                const nextMap = { ...(effectiveCfg.photoFitMap || {}), [item.mediaUrl]: nextFit };
                                patchStudioConfig({ photoFitMap: nextMap }, 4);
                              }}
                              title="Toggle full uncropped view vs fill frame for this item"
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase backdrop-blur-md transition ${
                                resolvePhotoFitMode(effectiveCfg, item.mediaUrl) === 'cover'
                                  ? 'bg-sky-500/85 text-white hover:bg-sky-400'
                                  : 'bg-emerald-500/85 text-slate-950 hover:bg-emerald-400'
                              }`}
                            >
                              {resolvePhotoFitMode(effectiveCfg, item.mediaUrl) === 'cover' ? 'Fill' : 'Full'}
                            </button>
                          </div>
                          <div className="absolute right-2 top-2 z-10 flex gap-1.5">
                            {!isVideo && (
                              <button
                                type="button"
                                onClick={() =>
                                  setCropModalState({
                                    mode: 'edit',
                                    index: idx,
                                    imageSrc: item.mediaUrl,
                                    fileName: `memory-${idx + 1}.jpg`,
                                    filterPreset: item.filterPreset || 'none',
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-black"
                              >
                                <Crop className="h-3 w-3 text-amber-300" /> Crop
                              </button>
                            )}
                            <label
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
                                isFullPage
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-black/75 text-white hover:bg-black'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isFullPage}
                                onChange={() => togglePhotoAsFullPage(item)}
                                className="h-3.5 w-3.5 rounded accent-amber-500"
                              />
                              <span>
                                {isVideo
                                  ? 'BG Video'
                                  : multiBgActive
                                  ? 'In BG'
                                  : 'BG Photo'}
                              </span>
                            </label>
                          </div>
                        </div>
                        <div className="p-3 space-y-2">
                          <input
                            value={item.caption || ''}
                            onChange={(e) => {
                              const next = [...draft.media];
                              next[idx] = { ...next[idx], caption: e.target.value };
                              updateDraft({ media: next }, { step: 4 });
                            }}
                            placeholder="Add a memory caption..."
                            className="w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <select
                              value={item.filterPreset || 'none'}
                              onChange={(e) => {
                                const nextFilter = e.target.value;
                                updateDraft((prev) => {
                                  const next = [...prev.media];
                                  next[idx] = { ...next[idx], filterPreset: nextFilter };
                                  const prevCfg = parseThemeConfig(prev.customThemeConfigJson || prev.themeConfigJson);
                                  if (prevCfg.fullPagePhotoUrl === item.mediaUrl) {
                                    return {
                                      ...prev,
                                      media: next,
                                      customThemeConfigJson: JSON.stringify({
                                        ...prevCfg,
                                        fullPagePhotoFilter: nextFilter,
                                      }),
                                    };
                                  }
                                  return { ...prev, media: next };
                                }, { step: 4 });
                              }}
                              className="rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-[11px]"
                            >
                              {PHOTO_FILTERS.map((f) => (
                                <option key={f.id} value={f.id}>Filter: {f.label}</option>
                              ))}
                            </select>
                            <select
                              value={item.frameStyle || 'clean'}
                              onChange={(e) => {
                                const next = [...draft.media];
                                next[idx] = { ...next[idx], frameStyle: e.target.value };
                                updateDraft({ media: next }, { step: 4 });
                              }}
                              className="rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-[11px]"
                            >
                              {PHOTO_FRAME_STYLES.map((fs) => (
                                <option key={fs.id} value={fs.id}>Frame: {fs.label}</option>
                              ))}
                            </select>
                          </div>
                          <input
                            value={item.stickerTag || ''}
                            onChange={(e) => {
                              const next = [...draft.media];
                              next[idx] = { ...next[idx], stickerTag: e.target.value };
                              updateDraft({ media: next }, { step: 4 });
                            }}
                            placeholder="Photo sticker badge (e.g., Forever, Goa '24)"
                            className="w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px]"
                          />
                          <div className="flex items-center justify-between">
                            <div className="flex gap-1">
                              <button type="button" onClick={() => movePhoto(idx, -1)} className="rounded-lg p-1.5 hover:bg-white/10">
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button type="button" onClick={() => movePhoto(idx, 1)} className="rounded-lg p-1.5 hover:bg-white/10">
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((prev) => {
                                  const filtered = prev.media.filter((_, i) => i !== idx);
                                  const prevCfg = parseThemeConfig(prev.customThemeConfigJson || prev.themeConfigJson);
                                  const nextBgUrls = (Array.isArray(prevCfg.bgPhotoUrls) ? prevCfg.bgPhotoUrls : []).filter(
                                    (u) => u !== item.mediaUrl
                                  );
                                  const nextPhotoUrl = prevCfg.fullPagePhotoUrl === item.mediaUrl ? (nextBgUrls[0] || '') : prevCfg.fullPagePhotoUrl;
                                  const nextVideoUrl = prevCfg.fullPageVideoUrl === item.mediaUrl ? '' : prevCfg.fullPageVideoUrl;
                                  const resetPhotoMode = prevCfg.bgMode === 'photo' && !nextPhotoUrl && nextBgUrls.length === 0;
                                  const resetVideoMode = prevCfg.bgMode === 'video' && !nextVideoUrl;
                                  const nextCfg = {
                                    ...prevCfg,
                                    fullPagePhotoUrl: nextPhotoUrl,
                                    bgPhotoUrls: nextBgUrls,
                                    fullPageVideoUrl: nextVideoUrl,
                                    bgMode: resetPhotoMode || resetVideoMode ? 'default' : prevCfg.bgMode,
                                  };
                                  return {
                                    ...prev,
                                    media: filtered,
                                    customThemeConfigJson: JSON.stringify(nextCfg),
                                  };
                                }, { step: 4 })
                              }
                              className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold">Theme Music, Voice &amp; Publish</h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Upload any music format, choose a theme soundtrack, and publish your shareable link.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => saveAndPublish(true)}
                    className="rounded-xl border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:bg-white/10"
                  >
                    {draftSaved ? 'Saved ✓' : 'Save Draft'}
                  </button>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => saveAndPublish(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white shadow-glow"
                  >
                    {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Publish &amp; Share
                  </button>
                </div>
              </div>

              <MusicImporterClipper
                draft={draft}
                updateDraft={(patch) => updateDraft(patch, { step: 5 })}
                onStatusNote={setStatusNote}
                onError={setErrorMsg}
              />

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Or Choose a Curated Theme Soundtrack
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {musicList.map((track) => {
                    const selected = !draft.customMusicUrl && draft.musicId === track.id;
                    const occasionMatch =
                      draft.occasionSlug &&
                      track.occasionTag &&
                      draft.occasionSlug.toLowerCase().includes(track.occasionTag.toLowerCase());
                    return (
                      <div
                        key={track.id}
                        onClick={() =>
                          updateDraft({
                            musicId: track.id,
                            musicTitle: track.title,
                            musicAudioUrl: track.audioUrl,
                            customMusicUrl: '',
                            customMusicTitle: '',
                            musicStartSec: 0,
                            musicDurationSec: 0,
                          }, { step: 5 })
                        }
                        className={`cursor-pointer rounded-2xl border p-4 transition ${
                          selected
                            ? 'border-amber-400 bg-amber-400/15'
                            : 'border-slate-200 dark:border-white/10 hover:border-amber-400/40'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold">{track.title}</p>
                              {occasionMatch && (
                                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                                  Recommended
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {track.artist} • {track.mood} • {track.durationSeconds}s
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const a = new Audio(resolveMediaUrl(track.audioUrl));
                              a.play().catch(() => {});
                            }}
                            className="rounded-full bg-amber-400/20 p-2 text-amber-400 hover:bg-amber-400 hover:text-slate-950"
                            title="Preview track"
                          >
                            <Play className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">Voice Note &amp; Audio Attachment</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Record your voice or attach any audio file (MP3, M4A, WAV, AAC, OGG, WebM, etc.). A play button will appear at the bottom of your message card.
                    </p>
                  </div>
                  {(draft.customVoiceUrl || (draft.voiceAudioUrl && !draft.voiceAudioUrl.includes('-dev-chime'))) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500 dark:text-emerald-300">
                      <Check className="h-3 w-3" /> Attached
                    </span>
                  )}
                </div>

                <input
                  ref={voiceFileInputRef}
                  type="file"
                  accept={AUDIO_ATTACHMENT_ACCEPT}
                  onChange={handleAttachVoiceFile}
                  className="hidden"
                />

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={voiceUploading}
                    onClick={toggleRecording}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                      recording
                        ? 'bg-rose-500 text-white animate-pulse shadow-md'
                        : 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-sm hover:opacity-95'
                    }`}
                  >
                    {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    {recording
                      ? `Stop Recording (${formatRecordTime(recordSeconds)})`
                      : 'Record Audio'}
                  </button>

                  <button
                    type="button"
                    disabled={voiceUploading || recording}
                    onClick={() => voiceFileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-400/10 px-4 py-2.5 text-xs font-semibold text-amber-600 dark:text-amber-300 transition hover:bg-amber-400/20 disabled:opacity-50"
                  >
                    {voiceUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {voiceUploading ? 'Uploading Audio...' : 'Attach Audio File'}
                  </button>
                </div>

                {(draft.customVoiceUrl || (draft.voiceAudioUrl && !draft.voiceAudioUrl.includes('-dev-chime'))) && (
                  <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <Volume2 className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <span className="truncate">
                          {attachedVoiceLabel || 'Attached Voice Audio'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveAttachedVoice}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                    <audio
                      controls
                      src={resolveMediaUrl(draft.customVoiceUrl || draft.voiceAudioUrl)}
                      className="w-full h-10"
                    />
                  </div>
                )}
              </div>

              {/* Publish Privacy, Slug & Active Schedule Summary */}
              {(() => {
                const timingSummary = computeTimingSummary(draft, new Date());
                return (
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold">Share Link Settings &amp; Schedule Summary</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {draft.scheduledAt ? `Opens ${timingSummary.openAt.toLocaleString()}` : 'Opens immediately'}
                          {' · '}
                          {timingSummary.expiresAt
                            ? `Closes ${timingSummary.expiresAt.toLocaleString()}`
                            : 'No fixed close time'}
                          {timingSummary.expireAfterOpenMinutes
                            ? ` · Expires ${formatReadableDuration(timingSummary.expireAfterOpenMinutes)} after recipient opens`
                            : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-[11px] font-semibold text-amber-500 dark:text-amber-300 hover:bg-amber-400/20"
                      >
                        Edit Open/Close Timing →
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Custom Link Name (Optional)
                        </label>
                        <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5">
                          <span className="bg-black/10 dark:bg-white/10 px-2.5 py-2 text-[11px] text-slate-500 dark:text-slate-300 select-none">
                            /g/
                          </span>
                          <input
                            value={customSlug}
                            onChange={(e) => {
                              setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                              markStepChanged(5);
                            }}
                            placeholder="auto-generated if blank"
                            className="flex-1 bg-transparent px-2.5 py-2 text-xs focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="space-y-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white/50 dark:bg-white/[0.03] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="flex items-center gap-1.5 text-xs font-semibold">
                              {linkPasswordEnabled ? (
                                <Lock className="h-3.5 w-3.5 text-amber-400" />
                              ) : (
                                <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                              )}
                              Link Password
                            </span>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              {linkPasswordEnabled
                                ? 'Passcode required to open link'
                                : 'Open link — anyone can view'}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={linkPasswordEnabled}
                            onClick={() => {
                              setLinkPasswordEnabled((prev) => {
                                const next = !prev;
                                if (!next) setLinkPassword('');
                                return next;
                              });
                              markStepChanged(5);
                            }}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                              linkPasswordEnabled
                                ? 'border-amber-400 bg-amber-400 text-slate-950'
                                : 'border-slate-300 dark:border-white/20 bg-white/70 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:border-amber-400/50'
                            }`}
                          >
                            {linkPasswordEnabled ? 'Enabled' : 'Disabled'}
                          </button>
                        </div>

                        {linkPasswordEnabled && (
                          <div className="relative">
                            <input
                              type={showLinkPassword ? 'text' : 'password'}
                              value={linkPassword}
                              onChange={(e) => {
                                setLinkPassword(e.target.value);
                                markStepChanged(5);
                              }}
                              placeholder="Enter link password"
                              className="w-full rounded-xl border border-amber-400/40 bg-white/90 dark:bg-white/5 px-3 py-2 pr-9 text-xs focus:border-amber-400 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowLinkPassword((s) => !s)}
                              aria-label={showLinkPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-400"
                            >
                              {showLinkPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {videoJob && (
                      <div className="rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-3.5">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="inline-flex items-center gap-1.5">
                            <Film className="h-4 w-4 text-indigo-400" /> Video Engine: {videoJob.status} ({videoJob.progress}%)
                          </span>
                          <span>{videoJob.stageMessage}</span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/30">
                          <div
                            className="h-full bg-gradient-to-r from-amber-400 to-indigo-500 transition-all duration-500"
                            style={{ width: `${videoJob.progress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
          </div>

          {/* Sticky Pinned Left-Column Navigation Footer (Desktop Steps 1-5) */}
          <div className="hidden md:flex shrink-0 items-center justify-between gap-3 pt-2.5">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => goToStep(Math.max(1, step - 1))}
              className="rounded-xl border border-slate-200 dark:border-white/15 bg-white/60 dark:bg-white/[0.04] px-4 py-2.5 text-xs font-semibold hover:bg-white/15 disabled:opacity-40 transition"
            >
              ← Previous
            </button>

            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
              Step {step} of 5 · {STEPS[step - 1]?.label}
            </span>

            {step < 5 ? (
              <button
                type="button"
                onClick={handleContinueStep}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white px-5 py-2.5 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition shadow-sm"
              >
                <span>Next: {STEPS[step]?.shortLabel || STEPS[step]?.label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={publishing}
                onClick={() => saveAndPublish(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-5 py-2.5 text-xs font-bold text-white shadow-glow hover:opacity-95 transition"
              >
                {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>Publish Link</span>
              </button>
            )}
          </div>
        </div>

        {/* Fixed Live Preview Stage (Desktop Steps 1-5) */}
        <div className="hidden md:flex md:col-span-6 flex-col min-h-0 wishora-studio-col md:sticky md:top-20 gap-2.5">
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                <Eye className="h-4 w-4 text-amber-400" />
                <span>Live Preview</span>
                <div className="ml-1 inline-flex rounded-lg border border-slate-200 dark:border-white/15 bg-black/5 dark:bg-white/[0.04] p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    title="Desktop Stage View"
                    className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold transition ${
                      previewDevice === 'desktop'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    <Monitor className="h-3 w-3" /> PC
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('phone')}
                    title="Mobile Phone Preview Frame"
                    className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold transition ${
                      previewDevice === 'phone'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    <Smartphone className="h-3 w-3" /> Phone
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {draft.media.length > 0 && (
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/15 p-0.5 text-[10px] font-semibold">
                    <button
                      type="button"
                      onClick={() => scrollPreviewTo('hero')}
                      className="rounded px-1.5 py-0.5 hover:bg-white/10"
                      title="Scroll preview to top card"
                    >
                      Hero
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollPreviewTo('memories')}
                      className="rounded px-1.5 py-0.5 text-amber-400 hover:bg-amber-400/15"
                      title="Jump preview down to photo memories"
                    >
                      Memories
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowSafeZoneGuide((s) => !s)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                    showSafeZoneGuide
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-200 dark:border-white/15 hover:bg-white/10'
                  }`}
                  title="Visualize Smart Text Safe-Zone"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Safe
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewRevealMode((r) => !r);
                    setPreviewResetKey((k) => k + 1);
                  }}
                  className="rounded-lg border border-slate-200 dark:border-white/15 px-2 py-1 text-[11px] font-semibold hover:bg-white/10"
                >
                  {previewRevealMode ? 'Open Card' : 'Test Surprise'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewResetKey((k) => k + 1)}
                  className="rounded-lg border border-slate-200 dark:border-white/15 p-1 hover:bg-white/10"
                  title="Replay animation"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div
              ref={previewScrollRef}
              className="md:flex-1 md:min-h-0 max-h-[75dvh] md:max-h-none overflow-y-auto studio-scrollbar rounded-3xl"
            >
              <div
                className={
                  previewDevice === 'phone'
                    ? 'mx-auto w-full max-w-[360px] rounded-[2rem] border-4 border-slate-700/70 shadow-2xl overflow-hidden transition-all'
                    : 'w-full min-h-full transition-all'
                }
              >
                <GreetingExperiencePlayer
                  key={previewResetKey}
                  greeting={previewGreetingData}
                  autoStartReveal={!previewRevealMode}
                  compact
                  allowReactions={false}
                  showSafeZoneGuide={showSafeZoneGuide}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={publishing}
              onClick={() => saveAndPublish(false)}
              className="shrink-0 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 py-2.5 text-xs font-bold text-white shadow-glow hover:opacity-95 transition"
            >
              {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Publish & Get Shareable Link
            </button>
          </div>
      </div>

      {/* Mobile Full-Screen Live Preview Modal */}
      {isMobile && mobilePreviewOpen && (
        <div
          onClick={() => setMobilePreviewOpen(false)}
          className="fixed inset-0 z-50 md:hidden flex flex-col bg-black/85 backdrop-blur-md p-3 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto my-auto w-full max-w-lg space-y-3"
          >
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-slate-950/90 px-3.5 py-2.5 text-white">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Eye className="h-4 w-4 text-amber-400" />
                <span>Live Preview</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewRevealMode((r) => !r);
                    setPreviewResetKey((k) => k + 1);
                  }}
                  className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-semibold"
                >
                  {previewRevealMode ? 'Open Card' : 'Test Surprise'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewResetKey((k) => k + 1)}
                  className="rounded-lg border border-white/15 p-1.5"
                  aria-label="Replay preview"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePreviewOpen(false)}
                  className="rounded-lg bg-white/15 p-1.5"
                  aria-label="Close preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[72dvh] overflow-y-auto rounded-3xl">
              <GreetingExperiencePlayer
                key={previewResetKey}
                greeting={previewGreetingData}
                autoStartReveal={!previewRevealMode}
                compact
                allowReactions={false}
                showSafeZoneGuide={showSafeZoneGuide}
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(false)}
                className="flex-1 rounded-2xl border border-white/20 bg-white/10 py-3 text-xs font-bold text-white"
              >
                Back to Edit
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={() => {
                  setMobilePreviewOpen(false);
                  saveAndPublish(false);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 py-3 text-xs font-bold text-white shadow-glow"
              >
                {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Publish Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Fixed Step Bubbles + Bottom-Right Next Button */}
      <div className="fixed inset-x-0 bottom-0 z-40 md:hidden border-t border-slate-200/80 dark:border-white/15 bg-white/95 dark:bg-[#0d0b14]/95 backdrop-blur-xl px-3 pt-2 pb-[calc(0.65rem+env(safe-area-inset-bottom))] shadow-[0_-12px_36px_rgba(0,0,0,0.35)]">
        {errorMsg && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-200">
            <span className="line-clamp-2">{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="shrink-0 rounded-full p-0.5 hover:bg-rose-500/20"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400 px-0.5">
          <span className="truncate">
            <span className="text-amber-500 dark:text-amber-300">Step {step} of 5</span> · {STEPS[step - 1]?.label}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300"
            >
              <Eye className="h-3 w-3" /> Preview
            </button>
            {step === 5 && (
              <button
                type="button"
                disabled={publishing}
                onClick={() => saveAndPublish(true)}
                className="shrink-0 text-amber-500 dark:text-amber-300 underline"
              >
                {draftSaved ? 'Saved ✓' : 'Save Draft'}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          {/* 5 Step Bubble Buttons */}
          <div className="flex flex-1 min-w-0 items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
            {STEPS.map((s) => {
              const active = step === s.id;
              const changed = Boolean(draft.changedSteps?.[s.id]);
              const isNextImmediate = s.id === step + 1 && s.id > maxUnlockedStep;
              const locked = s.id > maxUnlockedStep && !isNextImmediate;

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleMobileBubbleClick(s.id)}
                  aria-label={`Step ${s.id}: ${s.label}`}
                  title={s.label}
                  className={`relative flex h-7 w-7 min-[380px]:h-8 min-[380px]:w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-all active:scale-95 ${
                    active
                      ? 'bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-500 text-white shadow-glow ring-2 ring-amber-300/60 scale-105'
                      : changed
                      ? 'border border-emerald-400/70 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                      : locked
                      ? 'border border-slate-200/70 dark:border-white/10 bg-slate-100/60 dark:bg-white/[0.03] text-slate-400 opacity-50'
                      : 'border border-slate-300 dark:border-white/20 bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {s.id}
                  {changed && !active && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-1 ring-white dark:ring-[#0d0b14]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Bottom-Right Next / Publish Button */}
          {step < 5 ? (
            <button
              type="button"
              onClick={handleContinueStep}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-3.5 py-2 text-xs font-bold text-white shadow-glow active:scale-95 transition"
            >
              <span>Next</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={publishing}
              onClick={() => saveAndPublish(false)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 px-3.5 py-2 text-xs font-bold text-white shadow-glow active:scale-95 transition disabled:opacity-60"
            >
              {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>Publish</span>
            </button>
          )}
        </div>
      </div>

      <PhotoCropModal
        open={Boolean(cropModalState)}
        imageSrc={cropModalState?.imageSrc || ''}
        fileName={cropModalState?.fileName || 'photo.jpg'}
        filterPreset={cropModalState?.filterPreset || 'none'}
        isNewUpload={cropModalState?.mode === 'new'}
        onClose={closeCropModal}
        onUseFullPhoto={handleUseOriginalFullUpload}
        onApplyCrop={handleApplyCrop}
      />

      {publishedGreeting && (
        <ShareModal
          greeting={publishedGreeting}
          onClose={() => {
            setPublishedGreeting(null);
            setSearchParams({ step: '1' }, { replace: true });
          }}
        />
      )}
    </div>
  );
}
