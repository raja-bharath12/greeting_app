import { Download, Film } from 'lucide-react';

export default function VideoPlayer({ videoUrl, aspectRatio = '16:9', title = 'Cinematic Greeting' }) {
  const isMp4 = videoUrl && videoUrl.toLowerCase().endsWith('.mp4');

  if (!isMp4) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-5 text-sm text-amber-200">
        <div className="flex items-center gap-2 font-semibold">
          <Film className="h-4 w-4 text-amber-300" />
          Interactive Cinematic Sequence Active
        </div>
        <p className="mt-1 text-xs opacity-85">
          Running in interactive HTML5 cinematic mode. Configure FFmpeg in the video-engine worker for downloadable MP4 files.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className={`overflow-hidden rounded-2xl border border-white/15 bg-black ${aspectRatio === '9:16' ? 'mx-auto max-w-xs aspect-[9/16]' : 'aspect-video w-full'}`}>
        <video src={videoUrl} controls playsInline preload="metadata" className="h-full w-full object-contain" />
      </div>
      <div className="flex justify-end">
        <a
          href={videoUrl}
          download={`${title.replace(/\s+/g, '-').toLowerCase()}.mp4`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:opacity-90"
        >
          <Download className="h-4 w-4" /> Download MP4
        </a>
      </div>
    </div>
  );
}
