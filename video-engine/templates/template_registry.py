"""Reusable animation & colour template definitions for the WISHORA Video Engine."""

from dataclasses import dataclass


@dataclass(frozen=True)
class VideoTemplate:
    slug: str
    bg_hex: str
    accent_hex: str
    text_hex: str
    transition: str
    fps: int = 30


DEFAULT_TEMPLATES = {
    "royal-gold": VideoTemplate("royal-gold", "#0f0c14", "#d4af37", "#ffffff", "fade"),
    "pink-dream": VideoTemplate("pink-dream", "#3b0a24", "#ec4899", "#fff1f5", "smoothleft"),
    "galaxy-cosmos": VideoTemplate("galaxy-cosmos", "#070b1e", "#818cf8", "#eef2ff", "circleopen"),
    "cinematic-premiere": VideoTemplate("cinematic-premiere", "#09090b", "#f59e0b", "#fafafa", "fadeblack"),
    "diya-radiance": VideoTemplate("diya-radiance", "#240a03", "#f59e0b", "#fffbeb", "radial"),
    "kolam-sunrise": VideoTemplate("kolam-sunrise", "#422006", "#facc15", "#fefce8", "wipeup"),
}


def resolve_template(slug: str, config: dict | None = None) -> VideoTemplate:
    if slug in DEFAULT_TEMPLATES:
        return DEFAULT_TEMPLATES[slug]
    bg = (config or {}).get("bg", "#0f172a")
    accent = (config or {}).get("accent", "#f59e0b")
    return VideoTemplate(slug=slug or "custom", bg_hex=bg, accent_hex=accent, text_hex="#ffffff", transition="fade")
