import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Clock,
  Loader2,
  Minus,
  Music2,
  Pause,
  Play,
  Plus,
  Scissors,
  Trash2,
  Upload,
} from 'lucide-react';
import { resolveMediaUrl, wishoraApi } from '../../services/api';
import { useStopAudioOnLeave } from '../../hooks/useStopAudioOnLeave';

const BAR_COUNT = 72;
const DURATION_PRESETS = [15, 30, 45, 60, 90, 120];

function buildFallbackWaveform(count = BAR_COUNT) {
  return Array.from({ length: count }, (_, i) => {
    const wave = 0.42 + 0.32 * Math.sin(i * 0.45) + 0.18 * Math.cos(i * 1.15);
    return Math.min(1, Math.max(0.18, Number(wave.toFixed(2))));
  });
}

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function cleanSongTitle(filename = '') {
  return filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

async function decodeWaveformFromArrayBuffer(arrayBuffer, barCount = BAR_COUNT) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = audioBuffer.getChannelData(0);
    const totalSamples = channelData.length;
    const blockSize = Math.max(1, Math.floor(totalSamples / barCount));
    const bars = [];
    let maxRms = 0.001;

    for (let i = 0; i < barCount; i++) {
      const start = i * blockSize;
      const end = Math.min(totalSamples, start + blockSize);
      let sumSq = 0;
      const stride = Math.max(1, Math.floor((end - start) / 256));
      let count = 0;
      for (let j = start; j < end; j += stride) {
        const sample = channelData[j];
        sumSq += sample * sample;
        count++;
      }
      const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
      bars.push(rms);
      if (rms > maxRms) maxRms = rms;
    }

    const normalized = bars.map((val) =>
      Math.min(1, Math.max(0.16, Number((val / maxRms).toFixed(2))))
    );
    return {
      bars: normalized,
      durationSec: audioBuffer.duration || 0,
    };
  } finally {
    ctx.close().catch(() => {});
  }
}

export default function MusicImporterClipper({
  draft,
  updateDraft,
  onStatusNote,
  onError,
}) {
  const fileInputRef = useRef(null);
  const trackContainerRef = useRef(null);
  const previewAudioRef = useRef(null);
  const dragStateRef = useRef(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [bars, setBars] = useState(() => buildFallbackWaveform());
  const [trackDuration, setTrackDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [localError, setLocalError] = useState('');

  const resolvedCustomUrl = resolveMediaUrl(draft.customMusicUrl);
  const hasCustomMusic = Boolean(draft.customMusicUrl);

  const effectiveTotalDuration = trackDuration > 0 ? trackDuration : Math.max(180, (draft.musicStartSec || 0) + (draft.musicDurationSec || 30));
  const rawStartSec = Math.max(0, Number(draft.musicStartSec) || 0);
  const rawClipDuration = Math.max(0, Number(draft.musicDurationSec) || 0);
  const activeClipDuration = rawClipDuration === 0
    ? Math.max(0, effectiveTotalDuration - rawStartSec)
    : Math.min(rawClipDuration, Math.max(1, effectiveTotalDuration - rawStartSec));
  const maxAllowedStart = rawClipDuration > 0
    ? Math.max(0, effectiveTotalDuration - Math.min(rawClipDuration, effectiveTotalDuration))
    : Math.max(0, effectiveTotalDuration - 5);
  const clampedStartSec = Math.min(rawStartSec, maxAllowedStart);
  const clipEndSec = clampedStartSec + activeClipDuration;

  const updateWindow = (nextStart, nextDur) => {
    const dur = Math.max(0, Number(nextDur) || 0);
    const maxS = dur > 0
      ? Math.max(0, effectiveTotalDuration - Math.min(dur, effectiveTotalDuration))
      : Math.max(0, effectiveTotalDuration - 5);
    const safeStart = Math.round(Math.min(Math.max(0, Number(nextStart) || 0), maxS) * 10) / 10;
    const safeDur = dur === 0 ? 0 : Math.round(Math.min(Math.max(5, dur), Math.max(5, effectiveTotalDuration)) * 10) / 10;
    updateDraft({
      musicStartSec: safeStart,
      musicDurationSec: safeDur,
    });
    return { safeStart, safeDur };
  };

  useEffect(() => {
    if (!resolvedCustomUrl) {
      setPlaying(false);
      setPlayheadSec(0);
      setTrackDuration(0);
      setBars(buildFallbackWaveform());
      return;
    }

    let cancelled = false;
    fetch(resolvedCustomUrl)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf ? decodeWaveformFromArrayBuffer(buf) : null))
      .then((decoded) => {
        if (cancelled || !decoded) return;
        setBars(decoded.bars);
        if (decoded.durationSec > 0) {
          setTrackDuration(decoded.durationSec);
        }
      })
      .catch(() => {
        // Fallback waveform & HTMLAudioElement duration metadata still handle playback cleanly
      });

    return () => {
      cancelled = true;
    };
  }, [resolvedCustomUrl]);

  const stopPreview = () => {
    const el = previewAudioRef.current;
    if (el) el.pause();
    setPlaying(false);
  };

  useStopAudioOnLeave(stopPreview);

  const playClipFrom = (startPoint = clampedStartSec) => {
    const el = previewAudioRef.current;
    if (!el || !resolvedCustomUrl) return;
    try {
      el.currentTime = startPoint;
      setPlayheadSec(startPoint);
    } catch {
      // Wait for metadata
    }
    el.play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  };

  const togglePlay = () => {
    const el = previewAudioRef.current;
    if (!el) return;
    if (playing) {
      stopPreview();
    } else {
      const startAt = playheadSec >= clampedStartSec && playheadSec < clipEndSec - 0.25
        ? playheadSec
        : clampedStartSec;
      playClipFrom(startAt);
    }
  };

  const handleFileImport = async (file) => {
    if (!file) return;
    setLocalError('');
    onError?.('');

    if (file.size > 25 * 1024 * 1024) {
      const msg = 'Audio file exceeds 25 MB limit. Please choose a smaller track.';
      setLocalError(msg);
      onError?.(msg);
      return;
    }

    setUploading(true);
    stopPreview();

    let decodedDur = 0;
    try {
      const buffer = await file.arrayBuffer();
      const decoded = await decodeWaveformFromArrayBuffer(buffer);
      if (decoded) {
        setBars(decoded.bars);
        if (decoded.durationSec > 0) {
          decodedDur = decoded.durationSec;
          setTrackDuration(decoded.durationSec);
        }
      }
    } catch {
      // Continue upload even if browser cannot pre-decode certain containers
    }

    const defaultTitle = cleanSongTitle(file.name) || 'My Custom Song';
    const initialClipLen = decodedDur > 0 && decodedDur < 30 ? Math.max(5, Math.floor(decodedDur)) : 30;

    try {
      const asset = await wishoraApi.uploadMedia(file, 'music');
      updateDraft({
        customMusicUrl: asset.url,
        customMusicTitle: defaultTitle,
        musicStartSec: 0,
        musicDurationSec: initialClipLen,
      });
      setPlayheadSec(0);
      onStatusNote?.(`Imported "${defaultTitle}". Drag the amber highlight to pick any song section and extend time below.`);
    } catch (err) {
      const status = err?.response?.status;
      const msg = status === 413
        ? 'Song exceeded the server upload size limit (likely 1 MB Nginx default). Try a shorter MP3 clip or set client_max_body_size 30M on your EC2 Nginx config.'
        : (err?.response?.data?.message || 'Failed to upload custom song. Please try an MP3, M4A, WAV, or AAC file under 25 MB.');
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) handleFileImport(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileImport(file);
  };

  const handleTrackPointerDown = (mode, e) => {
    if (!trackContainerRef.current) return;
    e.stopPropagation();
    e.preventDefault();

    const rect = trackContainerRef.current.getBoundingClientRect();
    const clickRatio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const clickSec = clickRatio * effectiveTotalDuration;

    if (mode === 'jump') {
      const { safeStart } = updateWindow(clickSec, rawClipDuration || 30);
      if (playing) playClipFrom(safeStart);
      return;
    }

    dragStateRef.current = {
      mode,
      startClientX: e.clientX,
      rectWidth: Math.max(1, rect.width),
      initialStart: clampedStartSec,
      initialDur: activeClipDuration,
      isFullSong: rawClipDuration === 0,
    };

    const onMove = (moveEvt) => {
      const st = dragStateRef.current;
      if (!st) return;
      const deltaPx = moveEvt.clientX - st.startClientX;
      const deltaSec = (deltaPx / st.rectWidth) * effectiveTotalDuration;

      if (st.mode === 'window') {
        const currentDur = draftRef.current.musicDurationSec || 0;
        const { safeStart } = updateWindow(st.initialStart + deltaSec, currentDur === 0 ? st.initialDur : currentDur);
        setPlayheadSec(safeStart);
      } else if (st.mode === 'right') {
        const nextDur = Math.min(effectiveTotalDuration - st.initialStart, Math.max(5, st.initialDur + deltaSec));
        updateWindow(st.initialStart, nextDur);
      } else if (st.mode === 'left') {
        const endFixed = st.initialStart + st.initialDur;
        const nextStart = Math.min(endFixed - 5, Math.max(0, st.initialStart + deltaSec));
        const nextDur = Math.max(5, endFixed - nextStart);
        updateWindow(nextStart, nextDur);
      }
    };

    const onUp = () => {
      const st = dragStateRef.current;
      dragStateRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (st && playing) {
        playClipFrom(draftRef.current.musicStartSec || 0);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleLoadedMetadata = () => {
    const el = previewAudioRef.current;
    if (el && Number.isFinite(el.duration) && el.duration > 0) {
      setTrackDuration(el.duration);
    }
  };

  const handleTimeUpdate = () => {
    const el = previewAudioRef.current;
    if (!el) return;
    setPlayheadSec(el.currentTime);
    if (clipEndSec > 0 && el.currentTime >= clipEndSec - 0.08) {
      el.currentTime = clampedStartSec;
    }
  };

  const removeCustomMusic = () => {
    stopPreview();
    setLocalError('');
    updateDraft({
      customMusicUrl: '',
      customMusicTitle: '',
      musicStartSec: 0,
      musicDurationSec: 30,
    });
    onStatusNote?.('Removed custom track — using curated Wishora soundtrack.');
  };

  const startPct = Math.min(100, Math.max(0, (clampedStartSec / effectiveTotalDuration) * 100));
  const widthPct = Math.min(100 - startPct, Math.max(2, (activeClipDuration / effectiveTotalDuration) * 100));
  const playheadPct = Math.min(100, Math.max(0, (playheadSec / effectiveTotalDuration) * 100));

  const sliderMaxDuration = Math.max(120, Math.ceil(effectiveTotalDuration));

  return (
    <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-500/[0.08] via-rose-500/[0.05] to-indigo-500/[0.08] p-4 sm:p-5 space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.mp4a,.wav,.aac,.ogg,.opus,.flac,.webm,.wma,.amr,.aiff,.aif,.caf,.3ga,.mka,.mid,.midi"
        onChange={handleInputChange}
        className="hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-slate-950 shadow">
            <Scissors className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              Import Song from Mobile or Laptop
              {hasCustomMusic && (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                  Active
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select any chorus or favourite part across the waveform and extend the duration (15s to Full Song).
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition disabled:opacity-50"
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {uploading ? 'Uploading Song...' : hasCustomMusic ? 'Change Song' : 'Import Song'}
        </button>
      </div>

      {localError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400">
          {localError}
        </div>
      )}

      {!hasCustomMusic ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
            dragOver
              ? 'border-amber-400 bg-amber-400/15 scale-[1.01]'
              : 'border-slate-300 dark:border-white/15 hover:border-amber-400/60 hover:bg-white/[0.03]'
          }`}
        >
          <AudioLines className="mx-auto h-8 w-8 text-amber-400" />
          <p className="mt-2 text-sm font-semibold">
            {uploading ? 'Uploading and analyzing waveform...' : 'Tap or drag & drop any audio track (MP3, M4A, AAC, WAV, OGG, OPUS, FLAC, WMA, AMR, CAF, AIFF)'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Supports phone music, voice memos, Downloads, or laptop audio folders (up to 25 MB)
          </p>
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/75 dark:bg-slate-950/60 p-4">
          <audio
            ref={previewAudioRef}
            src={resolvedCustomUrl}
            preload="metadata"
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => playClipFrom(clampedStartSec)}
          />

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <button
                type="button"
                onClick={togglePlay}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-slate-950 shadow-glow hover:scale-105 transition"
                aria-label={playing ? 'Pause selected clip' : 'Play selected clip'}
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
              </button>
              <div className="min-w-0 flex-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Music2 className="h-3 w-3 text-amber-400" /> Custom Track Title
                </label>
                <input
                  type="text"
                  value={draft.customMusicTitle || ''}
                  onChange={(e) => updateDraft({ customMusicTitle: e.target.value })}
                  placeholder="Enter song name shown on card..."
                  className="mt-0.5 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-transparent px-2.5 py-1 text-sm font-semibold focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={removeCustomMusic}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-2.5 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          </div>

          {/* Instagram Notes Waveform Selector */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-amber-500 dark:text-amber-300">
                Selected: {formatClock(clampedStartSec)} → {formatClock(clipEndSec)}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {rawClipDuration === 0 ? `Full remaining (${Math.round(activeClipDuration)}s)` : `${Math.round(activeClipDuration)}s clip`}
                {trackDuration > 0 ? ` · Total ${formatClock(trackDuration)}` : ''}
              </span>
            </div>

            <div
              ref={trackContainerRef}
              onPointerDown={(e) => handleTrackPointerDown('jump', e)}
              className="relative h-20 w-full cursor-pointer overflow-hidden rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-900/90 px-1.5 py-2.5 touch-none select-none"
            >
              {/* Waveform Bars */}
              <div className="flex h-full w-full items-center justify-between gap-[2px]">
                {bars.map((heightRatio, idx) => {
                  const barPct = ((idx + 0.5) / bars.length) * 100;
                  const inside = barPct >= startPct && barPct <= startPct + widthPct;
                  return (
                    <div
                      key={idx}
                      className={`flex-1 rounded-full transition-colors duration-75 ${
                        inside
                          ? 'bg-gradient-to-t from-amber-400 via-rose-400 to-amber-200'
                          : 'bg-slate-600/55'
                      }`}
                      style={{ height: `${Math.round(heightRatio * 100)}%` }}
                    />
                  );
                })}
              </div>

              {/* Draggable Window Frame (Instagram Notes style) */}
              <div
                onPointerDown={(e) => handleTrackPointerDown('window', e)}
                style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                className="absolute inset-y-1 cursor-grab active:cursor-grabbing rounded-xl border-2 border-amber-300 bg-amber-300/10 shadow-[0_0_20px_rgba(251,191,36,0.25)]"
              >
                {/* Left Trim Handle */}
                <div
                  onPointerDown={(e) => handleTrackPointerDown('left', e)}
                  title="Drag to adjust start time"
                  className="absolute -left-2 inset-y-2 flex w-3.5 cursor-ew-resize items-center justify-center rounded-full bg-amber-300 text-slate-950 shadow"
                >
                  <span className="h-5 w-0.5 rounded-full bg-slate-950/70" />
                </div>

                {/* Right Extend Handle */}
                <div
                  onPointerDown={(e) => handleTrackPointerDown('right', e)}
                  title="Drag to extend or shorten clip time"
                  className="absolute -right-2 inset-y-2 flex w-3.5 cursor-ew-resize items-center justify-center rounded-full bg-rose-400 text-slate-950 shadow"
                >
                  <span className="h-5 w-0.5 rounded-full bg-slate-950/70" />
                </div>
              </div>

              {/* Live Playhead */}
              {playing && (
                <div
                  style={{ left: `${playheadPct}%` }}
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_#fff]"
                />
              )}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tip: Drag the middle highlight to pick any verse or chorus, or pull the right handle to extend the clip time.
            </p>
          </div>

          {/* Extend Time & Fine-Tune Controls */}
          <div className="grid gap-3 pt-1 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-amber-400" /> Clip Length (Extend Time)
                </span>
                <span className="text-amber-500 dark:text-amber-300">
                  {rawClipDuration === 0 ? 'Full Song' : `${Math.round(rawClipDuration)}s`}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DURATION_PRESETS.map((sec) => {
                  const disabled = trackDuration > 0 && sec > Math.ceil(trackDuration);
                  const active = Math.round(rawClipDuration) === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      disabled={disabled}
                      onClick={() => updateWindow(clampedStartSec, sec)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-200/70 dark:bg-white/10 hover:bg-amber-400/20 disabled:opacity-35'
                      }`}
                    >
                      {sec}s
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => updateWindow(clampedStartSec, 0)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    rawClipDuration === 0
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-200/70 dark:bg-white/10 hover:bg-emerald-400/20'
                  }`}
                >
                  Full Song
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateWindow(clampedStartSec, (rawClipDuration || Math.round(activeClipDuration)) - 5)}
                  className="rounded-lg border border-slate-200 dark:border-white/15 p-1 hover:bg-white/10"
                  title="Shorten by 5 seconds"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <input
                  type="range"
                  min={5}
                  max={sliderMaxDuration}
                  step={1}
                  value={rawClipDuration === 0 ? Math.round(activeClipDuration) : Math.round(rawClipDuration)}
                  onChange={(e) => updateWindow(clampedStartSec, Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
                <button
                  type="button"
                  onClick={() => updateWindow(clampedStartSec, (rawClipDuration || Math.round(activeClipDuration)) + 5)}
                  className="rounded-lg border border-slate-200 dark:border-white/15 p-1 hover:bg-white/10"
                  title="Extend by 5 seconds"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Start Timestamp</span>
                <span className="text-amber-500 dark:text-amber-300">{formatClock(clampedStartSec)}</span>
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(1, Number(maxAllowedStart.toFixed(1)))}
                step={0.5}
                value={clampedStartSec}
                onChange={(e) => {
                  const { safeStart } = updateWindow(Number(e.target.value), rawClipDuration);
                  setPlayheadSec(safeStart);
                  if (playing && previewAudioRef.current) {
                    previewAudioRef.current.currentTime = safeStart;
                  }
                }}
                className="w-full accent-rose-400 mt-1"
              />

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const { safeStart } = updateWindow(clampedStartSec - 1, rawClipDuration);
                    if (playing && previewAudioRef.current) previewAudioRef.current.currentTime = safeStart;
                  }}
                  className="rounded-lg border border-slate-200 dark:border-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/10"
                >
                  −1s Start
                </button>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ends at {formatClock(clipEndSec)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const { safeStart } = updateWindow(clampedStartSec + 1, rawClipDuration);
                    if (playing && previewAudioRef.current) previewAudioRef.current.currentTime = safeStart;
                  }}
                  className="rounded-lg border border-slate-200 dark:border-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/10"
                >
                  +1s Start
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
