import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, Pause, Music, Waves } from 'lucide-react';
import { resolveMediaUrl } from '../../services/api';
import { useStopAudioOnLeave } from '../../hooks/useStopAudioOnLeave';

const MOOD_SCALES = {
  romantic: [220.0, 277.18, 329.63, 415.3, 493.88, 415.3],
  serene: [246.94, 293.66, 369.99, 440.0, 493.88, 369.99],
  festive: [261.63, 329.63, 369.99, 392.0, 493.88, 523.25],
  celebration: [261.63, 329.63, 392.0, 493.88, 523.25, 392.0],
};

function resolveMoodScale(occasionSlug = '') {
  const s = occasionSlug.toLowerCase();
  if (s.includes('love') || s.includes('anniversary') || s.includes('wedding')) {
    return MOOD_SCALES.romantic;
  }
  if (s.includes('miss') || s.includes('get-well') || s.includes('farewell') || s.includes('teacher')) {
    return MOOD_SCALES.serene;
  }
  if (s.includes('diwali') || s.includes('pongal') || s.includes('onam') || s.includes('holi') || s.includes('eid') || s.includes('raksha')) {
    return MOOD_SCALES.festive;
  }
  return MOOD_SCALES.celebration;
}

export default function AudioPlayer({
  src,
  title = 'Background Score',
  autoPlay = false,
  occasionSlug = '',
  startSec = 0,
  clipDurationSec = 0,
}) {
  const audioRef = useRef(null);
  const synthCtxRef = useRef(null);
  const synthTimerRef = useRef(null);
  const mutedRef = useRef(false);
  const boundsRef = useRef({ start: 0, clipDur: 0 });
  const userPausedRef = useRef(false);
  const unlockCleanupRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [synthMode, setSynthMode] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [audioLoadError, setAudioLoadError] = useState(false);

  const resolvedSrc = resolveMediaUrl(src);
  const parsedStart = Math.max(0, Number(startSec) || 0);
  const parsedClipDur = Math.max(0, Number(clipDurationSec) || 0);
  boundsRef.current = { start: parsedStart, clipDur: parsedClipDur };

  const computeWindow = (el) => {
    const dur = el && Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
    const rawStart = boundsRef.current.start;
    const safeStart = dur > 0 ? Math.min(rawStart, Math.max(0, dur - 0.5)) : rawStart;
    const rawClip = boundsRef.current.clipDur;
    const safeEnd = rawClip > 0 ? (dur > 0 ? Math.min(dur, safeStart + rawClip) : safeStart + rawClip) : dur;
    return { safeStart, safeEnd, dur };
  };

  const stopSynth = () => {
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (synthCtxRef.current) {
      synthCtxRef.current.close().catch(() => {});
      synthCtxRef.current = null;
    }
  };

  const startSynth = () => {
    stopSynth();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    synthCtxRef.current = ctx;

    const notes = resolveMoodScale(occasionSlug);
    let step = 0;

    const playChime = () => {
      if (!synthCtxRef.current || mutedRef.current) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[step % notes.length], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.65);
      step++;
    };

    playChime();
    synthTimerRef.current = setInterval(playChime, 1350);
    setSynthMode(true);
    setPlaying(true);
  };

  const seekIntoWindowIfNeeded = (el, forceStart = false) => {
    if (!el) return;
    const { safeStart, safeEnd } = computeWindow(el);
    if (forceStart || el.currentTime < safeStart - 0.1 || (safeEnd > 0 && el.currentTime >= safeEnd - 0.08)) {
      try {
        el.currentTime = safeStart;
      } catch {
        // Ignore seek error before metadata loads
      }
    }
  };

  const clearUnlockListeners = () => {
    if (unlockCleanupRef.current) {
      unlockCleanupRef.current();
      unlockCleanupRef.current = null;
    }
  };

  const audioErrorRef = useRef(false);

  const attachUnlockListeners = () => {
    clearUnlockListeners();
    const events = ['pointerdown', 'click', 'touchstart', 'touchend', 'keydown'];
    const handleFirstGesture = () => {
      clearUnlockListeners();
      setAutoplayBlocked(false);
      const currentEl = audioRef.current;
      if (userPausedRef.current) return;
      if (!currentEl || audioErrorRef.current || currentEl.error) {
        startSynth();
        return;
      }
      seekIntoWindowIfNeeded(currentEl, false);
      currentEl
        .play()
        .then(() => {
          setPlaying(true);
          setAutoplayBlocked(false);
        })
        .catch(() => startSynth());
    };
    events.forEach((evt) => window.addEventListener(evt, handleFirstGesture, { capture: true, passive: true }));
    unlockCleanupRef.current = () => {
      events.forEach((evt) => window.removeEventListener(evt, handleFirstGesture, { capture: true }));
    };
  };

  useEffect(() => {
    userPausedRef.current = false;
    audioErrorRef.current = false;
    setAutoplayBlocked(false);
    setAudioLoadError(false);
  }, [resolvedSrc]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !resolvedSrc) return;
    setSynthMode(false);
    stopSynth();
    clearUnlockListeners();

    if (autoPlay && !userPausedRef.current) {
      seekIntoWindowIfNeeded(el, true);
      el.play()
        .then(() => {
          setPlaying(true);
          setAutoplayBlocked(false);
          clearUnlockListeners();
        })
        .catch(() => {
          setPlaying(false);
          if (!userPausedRef.current) {
            setAutoplayBlocked(true);
            attachUnlockListeners();
          }
        });
    }

    return () => {
      clearUnlockListeners();
      stopSynth();
    };
  }, [resolvedSrc, autoPlay]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !resolvedSrc) return;
    if (!el.paused) {
      seekIntoWindowIfNeeded(el, true);
    }
  }, [parsedStart, parsedClipDur, resolvedSrc]);

  useEffect(() => () => stopSynth(), []);

  const stopAllPlayback = () => {
    clearUnlockListeners();
    setAutoplayBlocked(false);
    stopSynth();
    setSynthMode(false);
    const el = audioRef.current;
    if (el) {
      try {
        el.pause();
      } catch {
        // Ignore audio pause errors
      }
    }
    setPlaying(false);
  };

  useStopAudioOnLeave(() => {
    userPausedRef.current = true;
    stopAllPlayback();
  });

  const handleLoadedMetadata = () => {
    const el = audioRef.current;
    if (!el) return;
    seekIntoWindowIfNeeded(el, true);
  };

  const handleTimeUpdate = () => {
    const el = audioRef.current;
    if (!el) return;
    const { safeStart, safeEnd } = computeWindow(el);
    if (safeEnd > 0 && el.currentTime >= safeEnd - 0.08) {
      el.currentTime = safeStart;
      if (el.paused && playing) {
        el.play().catch(() => {});
      }
    }
  };

  const handleEnded = () => {
    const el = audioRef.current;
    if (!el) {
      setPlaying(false);
      return;
    }
    const { safeStart } = computeWindow(el);
    el.currentTime = safeStart;
    el.play().catch(() => setPlaying(false));
  };

  const togglePlay = () => {
    clearUnlockListeners();
    setAutoplayBlocked(false);
    if (synthMode) {
      if (playing) {
        userPausedRef.current = true;
        stopSynth();
        setPlaying(false);
        setSynthMode(false);
      } else {
        userPausedRef.current = false;
        startSynth();
      }
      return;
    }

    const el = audioRef.current;
    if (!el || !resolvedSrc || audioLoadError) {
      if (playing) {
        userPausedRef.current = true;
        stopSynth();
        setPlaying(false);
      } else {
        userPausedRef.current = false;
        startSynth();
      }
      return;
    }
    if (playing) {
      userPausedRef.current = true;
      el.pause();
      setPlaying(false);
    } else {
      userPausedRef.current = false;
      seekIntoWindowIfNeeded(el, false);
      el.play()
        .then(() => {
          setPlaying(true);
          setAutoplayBlocked(false);
        })
        .catch(() => startSynth());
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    mutedRef.current = nextMuted;
    const el = audioRef.current;
    if (el) el.muted = nextMuted;
    setMuted(nextMuted);
  };

  return (
    <div className="inline-flex max-w-full flex-wrap items-center justify-end gap-2">
      {autoplayBlocked && !playing && autoPlay && (
        <button
          type="button"
          onClick={togglePlay}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-400/20 px-3 py-1 text-[11px] font-semibold text-amber-200 backdrop-blur-md shadow animate-pulse hover:bg-amber-400/30 transition"
        >
          <Volume2 className="h-3.5 w-3.5 text-amber-300" /> Tap anywhere for music
        </button>
      )}
      <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-black/55 backdrop-blur-xl px-3 py-1.5 text-xs text-white shadow-lg">
        {resolvedSrc && (
          <audio
            ref={audioRef}
            src={resolvedSrc}
            preload="auto"
            onPlay={() => {
              setPlaying(true);
              setAutoplayBlocked(false);
              clearUnlockListeners();
            }}
            onPause={() => setPlaying(false)}
            onError={() => {
              audioErrorRef.current = true;
              setAudioLoadError(true);
              if (autoPlay && !userPausedRef.current) {
                setAutoplayBlocked(true);
                attachUnlockListeners();
              }
            }}
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleEnded}
          />
        )}
        <button
          type="button"
          onClick={togglePlay}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-400 text-slate-950 hover:scale-105 transition"
          aria-label={playing ? 'Pause music' : 'Play music'}
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
        </button>
        <div className="flex items-center gap-1.5 max-w-[130px] sm:max-w-[185px] truncate">
          {synthMode ? (
            <Waves className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          ) : (
            <Music className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          )}
          <span className="truncate font-medium">{synthMode ? 'Ambient Chimes' : title}</span>
          {!synthMode && parsedClipDur > 0 && (
            <span className="shrink-0 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
              {Math.round(parsedClipDur)}s
            </span>
          )}
        </div>
        <button type="button" onClick={toggleMute} className="text-slate-300 hover:text-white" aria-label="Mute toggle">
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
