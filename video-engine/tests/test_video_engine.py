"""Unit tests for the WISHORA video engine templates, transitions, and renderer helpers."""

import sys
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parent.parent
if str(ENGINE_ROOT) not in sys.path:
    sys.path.insert(0, str(ENGINE_ROOT))

from audio.audio_mixer import build_audio_mix_args
from renderers.ffmpeg_renderer import render_title_card_image, resolve_dimensions
from templates.template_registry import resolve_template
from transitions.ffmpeg_transitions import build_xfade_filter


def test_resolve_dimensions():
    assert resolve_dimensions("1080p", "16:9") == (1920, 1080)
    assert resolve_dimensions("1080p", "9:16") == (1080, 1920)
    assert resolve_dimensions("720p", "9:16") == (720, 1280)


def test_xfade_filter():
    graph = build_xfade_filter(3, 5.0, "fade", 0.8)
    assert "xfade=transition=fade" in graph
    assert "[vout]" in graph


def test_template_resolution_and_title_card(tmp_path):
    tpl = resolve_template("royal-gold")
    assert tpl.accent_hex == "#d4af37"
    out = render_title_card_image(tmp_path / "card.png", 640, 360, tpl.bg_hex, tpl.accent_hex, "Happy Birthday", "Best wishes")
    assert out.exists() and out.stat().st_size > 0
    out_name_only = render_title_card_image(tmp_path / "name_only.png", 640, 360, tpl.bg_hex, tpl.accent_hex, "Aarav", "")
    assert out_name_only.exists() and out_name_only.stat().st_size > 0


def test_audio_mixer_args():
    inputs, graph = build_audio_mix_args("music.mp3", "voice.mp3", 30)
    assert len(inputs) == 6
    assert "amix=inputs=2" in graph
