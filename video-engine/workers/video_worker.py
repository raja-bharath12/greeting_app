"""Asynchronous Redis queue worker for WISHORA video rendering jobs."""

from __future__ import annotations

import json
import os
import sys
import time
from pathlib import Path

import redis
import requests

# Ensure video-engine root is importable
ENGINE_ROOT = Path(__file__).resolve().parent.parent
if str(ENGINE_ROOT) not in sys.path:
    sys.path.insert(0, str(ENGINE_ROOT))

from renderers.ffmpeg_renderer import GreetingVideoRenderer

REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))
QUEUE_KEY = os.getenv("REDIS_QUEUE_KEY", "wishora:video:jobs")
BACKEND_BASE_URL = os.getenv("BACKEND_BASE_URL", "http://localhost:8080")
OUTPUT_DIR = os.getenv("VIDEO_OUTPUT_DIR", str(ENGINE_ROOT / "output"))
FFMPEG_PATH = os.getenv("FFMPEG_PATH", "ffmpeg")


def post_callback(job_uuid: str, status: str, progress: int, stage_message: str, result_video_url: str | None = None, error_message: str | None = None):
    payload = {
        "status": status,
        "progress": progress,
        "stageMessage": stage_message,
        "resultVideoUrl": result_video_url,
        "errorMessage": error_message,
    }
    try:
        requests.post(
            f"{BACKEND_BASE_URL}/api/videos/jobs/{job_uuid}/callback",
            json=payload,
            timeout=10,
        )
    except Exception as exc:
        print(f"[video-worker] Failed to send callback for {job_uuid}: {exc}")


def run_worker():
    client = redis.Redis(host=REDIS_HOST, port=REDIS_PORT, decode_responses=True)
    renderer = GreetingVideoRenderer(OUTPUT_DIR, FFMPEG_PATH)
    print(f"[video-worker] Listening on redis://{REDIS_HOST}:{REDIS_PORT} queue={QUEUE_KEY}")

    while True:
        try:
            item = client.blpop(QUEUE_KEY, timeout=5)
            if not item:
                continue
            _, raw_payload = item
            job = json.loads(raw_payload)
            job_uuid = job["jobUuid"]
            print(f"[video-worker] Processing job {job_uuid} for greeting {job.get('greetingId')}")

            def on_progress(pct: int, msg: str):
                post_callback(job_uuid, "PROCESSING", pct, msg)

            out_file = renderer.render(job, progress_cb=on_progress)
            video_url = f"/videos/{out_file.name}"
            post_callback(job_uuid, "COMPLETED", 100, "Video rendered successfully", result_video_url=video_url)
            print(f"[video-worker] Completed job {job_uuid} -> {video_url}")
        except Exception as exc:
            print(f"[video-worker] Error: {exc}")
            if "job" in locals() and isinstance(job, dict) and "jobUuid" in job:
                post_callback(job["jobUuid"], "FAILED", 0, "Render failed", error_message=str(exc))
            time.sleep(2)


if __name__ == "__main__":
    run_worker()
