import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, Pause, Music, Waves } from 'lucide-react';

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
}) {
  const audioRef = useRef(null);
  const synthCtxRef = useRef(null);
  const synthTimerRef = useRef(null);
  const mutedRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [synthMode, setSynthMode] = useState(false);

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

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !src) return;
    if (autoPlay) {
      el.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
    return () => stopSynth();
  }, [src, autoPlay]);

  useEffect(() => () => stopSynth(), []);

  const togglePlay = () => {
    if (synthMode) {
      if (playing) {
        stopSynth();
        setPlaying(false);
        setSynthMode(false);
      } else {
        startSynth();
      }
      return;
    }

    const el = audioRef.current;
    if (!el || !src) {
      if (playing) {
        stopSynth();
        setPlaying(false);
      } else {
        startSynth();
      }
      return;
    }
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play()
        .then(() => setPlaying(true))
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
    <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-black/55 backdrop-blur-xl px-3 py-1.5 text-xs text-white shadow-lg">
      {src && <audio ref={audioRef} src={src} loop onEnded={() => setPlaying(false)} />}
      <button
        type="button"
        onClick={togglePlay}
        className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-400 text-slate-950 hover:scale-105 transition"
        aria-label={playing ? 'Pause music' : 'Play music'}
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
      </button>
      <div className="flex items-center gap-1.5 max-w-[115px] sm:max-w-[155px] truncate">
        {synthMode ? (
          <Waves className="h-3.5 w-3.5 text-amber-300 shrink-0" />
        ) : (
          <Music className="h-3.5 w-3.5 text-amber-300 shrink-0" />
        )}
        <span className="truncate font-medium">{synthMode ? 'Ambient Chimes' : title}</span>
      </div>
      <button type="button" onClick={toggleMute} className="text-slate-300 hover:text-white" aria-label="Mute toggle">
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>
    </div>
  );
}
