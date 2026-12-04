"""FFmpeg xfade transition helpers for photo slideshows."""

SUPPORTED_TRANSITIONS = {
    "fade",
    "fadeblack",
    "smoothleft",
    "smoothright",
    "circleopen",
    "radial",
    "wipeup",
    "dissolve",
}


def build_xfade_filter(clip_count: int, clip_duration: float, transition: str = "fade", trans_duration: float = 0.8) -> str:
    """Build an FFmpeg xfade filter chain across N video streams."""
    if clip_count <= 1:
        return "[0:v]null[vout]"

    xfade_name = transition if transition in SUPPORTED_TRANSITIONS else "fade"
    parts = []
    last_label = "[0:v]"
    for idx in range(1, clip_count):
        offset = max(0.5, (clip_duration - trans_duration) * idx)
        out_label = "[vout]" if idx == clip_count - 1 else f"[vx{idx}]"
        parts.append(
            f"{last_label}[{idx}:v]xfade=transition={xfade_name}:duration={trans_duration:.2f}:offset={offset:.2f}{out_label}"
        )
        last_label = out_label
    return ";".join(parts)
