import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  FileCode2,
  Film,
  FileText,
  Image as ImageIcon,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { wishoraApi } from '../../services/api';
import { recordGreetingCanvasVideo } from '../../utils/offlineVideoFallback';

const DOWNLOAD_OPTIONS = [
  {
    id: 'offline.html',
    title: 'Interactive Offline Card (.html)',
    badge: 'Full Experience',
    desc: 'Includes surprise reveal, secret note, chapters, embedded photos, music & voice — opens offline in any browser.',
    icon: FileCode2,
    accent: 'text-amber-400 bg-amber-400/15 border-amber-400/30',
  },
  {
    id: 'video.mp4',
    title: 'Greeting Video (Full 3D Scene)',
    badge: 'Matches Greeting',
    desc: 'Records your exact background, live 3D atmosphere, uncropped photos in your chosen layout & mixed music/voice.',
    icon: Film,
    accent: 'text-rose-400 bg-rose-400/15 border-rose-400/30',
  },
  {
    id: 'keepsake.pdf',
    title: 'Printable Memory Book (.pdf)',
    badge: 'Print & Archive',
    desc: 'Multi-page A4 keepsake PDF containing the full letter, secret note, memory chapters & photo album.',
    icon: FileText,
    accent: 'text-sky-400 bg-sky-400/15 border-sky-400/30',
  },
  {
    id: 'card.png',
    title: 'Photo Keepsake Poster (.png)',
    badge: 'Quick Image',
    desc: 'High-resolution 1080×1350 framed keepsake poster with theme artwork, featured photo & message.',
    icon: ImageIcon,
    accent: 'text-emerald-400 bg-emerald-400/15 border-emerald-400/30',
  },
];

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function sanitizeSlug(name) {
  const cleaned = String(name || 'wishora')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$|/g, '');
  return cleaned || 'wishora-keepsake';
}

function extractFilenameFromHeaders(headers, fallback) {
  const disp = headers?.['content-disposition'] || '';
  const match = disp.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
  return match && match[1] ? decodeURIComponent(match[1]) : fallback;
}

async function parseErrorResponse(err) {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      return JSON.parse(text);
    } catch {
      return { message: 'Download failed.' };
    }
  }
  return data || { message: err?.message || 'Download failed.' };
}

export default function DownloadKeepsakeModal({
  open,
  onClose,
  greeting,
  unlockedPassword = '',
  preferOwnerEndpoint = false,
}) {
  const [busyFormat, setBusyFormat] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [videoRatio, setVideoRatio] = useState(() => (greeting?.videoAspectRatio === '9:16' ? '9:16' : '16:9'));
  const [lastWasWebm, setLastWasWebm] = useState(false);

  if (!open || !greeting) return null;

  const slug = greeting.slug || greeting.sharedLink?.slug || '';
  const greetingId = greeting.id || null;
  const baseName = sanitizeSlug(greeting.recipientName);

  const handleDownload = async (format, { forceServerVideo = false } = {}) => {
    setErrorMsg('');
    setSuccessMsg('');
    setProgressNote('');
    setLastWasWebm(false);
    setBusyFormat(forceServerVideo ? 'server-mp4' : format);

    try {
      if (format === 'video.mp4' && !forceServerVideo) {
        setProgressNote('Preparing full 3D greeting video (background, atmosphere & uncropped photos)...');
        let exportGreeting = greeting;
        if (!Array.isArray(exportGreeting?.media) || (!exportGreeting?.themeConfigJson && !exportGreeting?.customThemeConfigJson)) {
          try {
            if (preferOwnerEndpoint && greetingId) {
              exportGreeting = await wishoraApi.getGreeting(greetingId);
            } else if (slug) {
              exportGreeting = unlockedPassword
                ? await wishoraApi.unlockPublicGreeting(slug, unlockedPassword, { countOpen: false })
                : await wishoraApi.viewPublicGreeting(slug, null, { countOpen: false });
            }
          } catch {
            // Fall back to the passed greeting snapshot
          }
        }
        const { blob, extension } = await recordGreetingCanvasVideo(exportGreeting, {
          aspectRatio: videoRatio,
          onProgress: (pct, label) => {
            setProgressNote(label || `Rendering greeting video... ${pct}%`);
          },
        });
        triggerBlobDownload(blob, `${baseName}-keepsake.${extension}`);
        if (extension === 'webm' && (slug || greetingId)) {
          setLastWasWebm(true);
        }
        setSuccessMsg(
          `Saved "${baseName}-keepsake.${extension}" with your background, 3D atmosphere & full photos!`
        );
        return;
      }

      if (!slug && !greetingId) {
        throw new Error('Please save or publish this greeting first to export full files with embedded media.');
      }

      if (format === 'video.mp4') {
        setProgressNote('Rendering server HD keepsake MP4 (with background, photos & audio)...');
      } else if (format === 'offline.html') {
        setProgressNote('Packaging interactive card, photos & audio for offline use...');
      } else if (format === 'keepsake.pdf') {
        setProgressNote('Composing printable A4 memory book...');
      } else {
        setProgressNote('Rendering high-res keepsake poster...');
      }

      const useOwned = preferOwnerEndpoint && greetingId;
      const res = useOwned || !slug
        ? await wishoraApi.downloadOwnedGreetingFile(greetingId, format)
        : await wishoraApi.downloadPublicGreetingFile(slug, format, unlockedPassword);

      const defaultExt = format === 'offline.html' ? 'keepsake.html' : format === 'keepsake.pdf' ? 'memory-book.pdf' : format === 'card.png' ? 'card.png' : 'keepsake.mp4';
      const filename = extractFilenameFromHeaders(res.headers, `${baseName}-${defaultExt}`);
      triggerBlobDownload(res.data, filename);
      setSuccessMsg(`Saved "${filename}" to your device for offline viewing!`);
    } catch (err) {
      const parsed = await parseErrorResponse(err);
      if (format === 'video.mp4' && forceServerVideo && parsed?.code === 'FFMPEG_UNAVAILABLE') {
        setErrorMsg('Server MP4 encoder (FFmpeg) is not installed on this server. Use the full 3D greeting video above.');
        return;
      }
      setErrorMsg(parsed?.message || err?.message || 'Unable to export this greeting.');
    } finally {
      setBusyFormat('');
      setProgressNote('');
    }
  };

  const modalContent = (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget && !busyFormat) {
          onClose?.();
        }
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-keepsake-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#151122] p-5 sm:p-6 text-slate-900 dark:text-slate-100 shadow-2xl space-y-4"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={Boolean(busyFormat)}
          aria-label="Close download modal"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-40"
        >
          <X className="h-5 w-5" />
        </button>

        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            <Download className="h-3.5 w-3.5" /> Save Offline Keepsake
          </span>
          <h2 id="download-keepsake-title" className="mt-2 font-serif text-2xl font-bold">
            Download Greeting for {greeting.recipientName || 'Keepsake'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Choose a file format to keep forever and view anytime without an internet connection.
          </p>
        </div>

        {progressNote && (
          <div className="flex items-center gap-2 rounded-2xl border border-amber-400/35 bg-amber-400/10 px-4 py-3 text-xs font-medium text-amber-700 dark:text-amber-200">
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>{progressNote}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-slate-600 dark:text-slate-300">Video Aspect Ratio</span>
          <div className="flex gap-1.5">
            {[
              { id: '16:9', label: '16:9 Landscape' },
              { id: '9:16', label: '9:16 Portrait' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                disabled={Boolean(busyFormat)}
                onClick={() => setVideoRatio(r.id)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  videoRatio === r.id
                    ? 'border-amber-400 bg-amber-400/20 text-amber-600 dark:text-amber-300'
                    : 'border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-amber-400/40'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {DOWNLOAD_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isBusy = busyFormat === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(busyFormat)}
                onClick={() => handleDownload(opt.id)}
                className="flex w-full items-start gap-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.04] p-3.5 text-left transition hover:border-amber-400/60 hover:bg-amber-400/5 disabled:opacity-60"
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${opt.accent}`}>
                  {isBusy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold">{opt.title}</span>
                    <span className="rounded-full bg-slate-200/80 dark:bg-white/10 px-2 py-0.5 text-[10px] font-semibold">
                      {opt.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {lastWasWebm && (slug || greetingId) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] px-3.5 py-2.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>This browser saved .webm. Need .mp4 for phone Gallery?</span>
            <button
              type="button"
              disabled={Boolean(busyFormat)}
              onClick={() => handleDownload('video.mp4', { forceServerVideo: true })}
              className="inline-flex items-center gap-1 font-bold text-amber-500 hover:underline disabled:opacity-50"
            >
              {busyFormat === 'server-mp4' && <Loader2 className="h-3 w-3 animate-spin" />}
              Try Server MP4
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
