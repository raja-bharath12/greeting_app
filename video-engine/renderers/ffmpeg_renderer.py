"""FFmpeg greeting video renderer supporting 720p/1080p and 16:9 or 9:16 exports."""

from __future__ import annotations

import json
import shutil
import subprocess
import textwrap
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

from templates.template_registry import resolve_template
from transitions.ffmpeg_transitions import build_xfade_filter


def resolve_dimensions(resolution: str, aspect_ratio: str) -> tuple[int, int]:
    is_vertical = aspect_ratio == "9:16"
    if resolution == "720p":
        return (720, 1280) if is_vertical else (1280, 720)
    return (1080, 1920) if is_vertical else (1920, 1080)


def _escape_drawtext(text: str) -> str:
    return (
        text.replace("\\", "\\\\")
        .replace(":", "\\:")
        .replace("'", "\\'")
        .replace("\n", " ")
    )


def render_title_card_image(
    out_path: Path,
    width: int,
    height: int,
    bg_hex: str,
    accent_hex: str,
    headline: str,
    subtitle: str = "",
) -> Path:
    """Create a crisp title/closing card PNG inside smart safe-zones (no platform logo watermark)."""
    img = Image.new("RGB", (width, height), bg_hex)
    draw = ImageDraw.Draw(img)

    # Smart outer safe-zone border frame
    margin = max(28, width // 24)
    draw.rectangle([margin, margin, width - margin, height - margin], outline=accent_hex, width=4)

    font_lg = ImageFont.load_default()
    font_sm = ImageFont.load_default()

    headline_clean = (headline or "").strip()[:80]
    subtitle_clean = (subtitle or "").strip()

    if subtitle_clean:
        wrapped = textwrap.wrap(subtitle_clean[:220], width=48)[:4]
        draw.text((width // 2, height // 2 - 42), headline_clean, fill=accent_hex, anchor="mm", font=font_lg)
        for idx, line in enumerate(wrapped):
            draw.text((width // 2, height // 2 + 12 + idx * 22), line, fill="#ffffff", anchor="mm", font=font_sm)
    else:
        draw.text((width // 2, height // 2), headline_clean, fill=accent_hex, anchor="mm", font=font_lg)

    img.save(out_path, format="PNG")
    return out_path


class GreetingVideoRenderer:
    def __init__(self, output_dir: str, ffmpeg_bin: str = "ffmpeg"):
        self.output_dir = Path(output_dir).resolve()
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.ffmpeg_bin = ffmpeg_bin

    def is_ffmpeg_available(self) -> bool:
        return shutil.which(self.ffmpeg_bin) is not None

    def render(self, job: dict[str, Any], progress_cb=None) -> Path:
        job_uuid = job["jobUuid"]
        greeting_id = job["greetingId"]
        resolution = job.get("resolution", "1080p")
        aspect_ratio = job.get("aspectRatio", "16:9")
        duration = int(job.get("durationSeconds", 15))
        width, height = resolve_dimensions(resolution, aspect_ratio)

        config_raw = job.get("themeConfigJson")
        config = json.loads(config_raw) if isinstance(config_raw, str) and config_raw else {}
        template = resolve_template(job.get("themeSlug", ""), config)

        work_dir = self.output_dir / f"tmp_{job_uuid[:8]}"
        work_dir.mkdir(parents=True, exist_ok=True)

        if progress_cb:
            progress_cb(20, "Creating opening and closing scenes...")

        recipient = (job.get("recipientName") or "").strip()
        sender = (job.get("senderName") or "").strip()

        intro_png = render_title_card_image(
            work_dir / "intro.png",
            width,
            height,
            template.bg_hex,
            template.accent_hex,
            f"For {recipient}" if recipient else "",
            job.get("message", "")[:220],
        )
        # Render only the sender name on the closing scene without any platform logo/watermark
        outro_png = render_title_card_image(
            work_dir / "outro.png",
            width,
            height,
            template.bg_hex,
            template.accent_hex,
            sender,
            "",
        )

        out_mp4 = self.output_dir / f"wishora-{greeting_id}-{job_uuid[:8]}.mp4"
        if not self.is_ffmpeg_available():
            raise RuntimeError(
                "FFmpeg binary not found on PATH. Install FFmpeg or run inside the Wishora Docker container."
            )

        if progress_cb:
            progress_cb(60, "Encoding MP4 with transitions...")

        clip_dur = max(3.0, duration / 2.0)
        xfade = build_xfade_filter(2, clip_dur, template.transition, 0.8)
        cmd = [
            self.ffmpeg_bin,
            "-y",
            "-loop", "1", "-t", f"{clip_dur:.2f}", "-i", str(intro_png),
            "-loop", "1", "-t", f"{clip_dur:.2f}", "-i", str(outro_png),
            "-filter_complex",
            f"[0:v]scale={width}:{height},setsar=1,format=yuv420p[0v];"
            f"[1:v]scale={width}:{height},setsar=1,format=yuv420p[1v];"
            f"{xfade.replace('[0:v]', '[0v]').replace('[1:v]', '[1v]')}",
            "-map", "[vout]",
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "23",
            "-movflags", "+faststart",
            str(out_mp4),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

        if progress_cb:
            progress_cb(95, "Finalizing MP4 export...")

        shutil.rmtree(work_dir, ignore_errors=True)
        return out_mp4
