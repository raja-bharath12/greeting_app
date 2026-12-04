"""Audio mixing helpers for combining background music and AI voice narration."""


def build_audio_mix_args(music_path: str | None, voice_path: str | None, duration_seconds: int) -> tuple[list[str], str | None]:
    """Return FFmpeg input flags and filter_complex audio graph for music + voice."""
    inputs: list[str] = []
    if music_path and voice_path:
        inputs.extend(["-stream_loop", "-1", "-i", music_path, "-i", voice_path])
        # Duck music volume to 30% when voice narration is present
        filter_str = (
            f"[a_music]atrim=0:{duration_seconds},volume=0.30[m];"
            f"[a_voice]apad=whole_dur={duration_seconds}[v];"
            "[m][v]amix=inputs=2:duration=first:dropout_transition=2[aout]"
        )
        return inputs, filter_str
    if music_path:
        inputs.extend(["-stream_loop", "-1", "-i", music_path])
        return inputs, f"[a_music]atrim=0:{duration_seconds},afade=t=out:st={max(1, duration_seconds - 2)}:d=2[aout]"
    if voice_path:
        inputs.extend(["-i", voice_path])
        return inputs, f"[a_voice]apad=whole_dur={duration_seconds}[aout]"
    return [], None
