"""
Moondream processor – real caption/VQA when MOONDREAM_USE_REAL=1, else stub.
Rate limit: 1–2 FPS. Output: video_caption events. Optional (real requires transformers/torch).
"""

import base64
import os
import time
from io import BytesIO
from typing import Any

import requests

from .base import Processor

# Stub fallback when real not configured or on failure
MOCK_CAPTIONS = [
    "Dashboard view with system metrics.",
    "Health panel showing three systems.",
    "Conflict alert and resolution controls visible.",
    "Topology graph and live event stream.",
]

# Sample image for MOCK when frame has no image
SAMPLE_IMAGE_URL = "https://storage.googleapis.com/cvdf-datasets/inference/example_image.jpg"

# 1–2 FPS = run at most every 0.5s
MOONDREAM_MIN_INTERVAL = 0.5

# Lazy-loaded model (heavy)
_model = None


def _stub_caption(frame: dict[str, Any]) -> tuple[str, bool]:
    import random
    return random.choice(MOCK_CAPTIONS), True


def _load_image(frame: dict[str, Any]) -> "Any | None":
    """Get PIL Image from frame: image_url, image_base64, image_path, or fetch SAMPLE_IMAGE_URL."""
    try:
        from PIL import Image
    except ImportError:
        return None
    url = frame.get("image_url") or (frame.get("image") if isinstance(frame.get("image"), str) else None)
    if url:
        try:
            r = requests.get(url, timeout=10)
            if r.status_code == 200:
                return Image.open(BytesIO(r.content)).convert("RGB")
        except Exception:
            pass
    b64 = frame.get("image_base64")
    if b64:
        try:
            raw = base64.b64decode(b64)
            return Image.open(BytesIO(raw)).convert("RGB")
        except Exception:
            pass
    path = frame.get("image_path")
    if path and isinstance(path, str) and os.path.isfile(path):
        try:
            return Image.open(path).convert("RGB")
        except Exception:
            pass
    # MOCK: use sample URL
    try:
        r = requests.get(SAMPLE_IMAGE_URL, timeout=10)
        if r.status_code == 200:
            return Image.open(BytesIO(r.content)).convert("RGB")
    except Exception:
        pass
    return None


def _caption_with_moondream(image: "Any", model_id: str) -> str | None:
    """Run Moondream caption on PIL image. Returns caption or None on failure."""
    global _model
    try:
        from transformers import AutoModelForCausalLM, AutoTokenizer
    except ImportError:
        return None
    try:
        if _model is None:
            _model = AutoModelForCausalLM.from_pretrained(
                model_id,
                revision=os.environ.get("MOONDREAM_REVISION", "2025-04-14"),
                trust_remote_code=True,
            )
            _model.eval()
        out = _model.caption(image, length="short")
        cap = out.get("caption") if isinstance(out, dict) else out
        if isinstance(cap, str):
            return cap.strip() or None
        return None
    except Exception:
        return None


class MoondreamProcessor(Processor):
    """Real Moondream caption when MOONDREAM_USE_REAL=1 and rate limit allows; else stub. Optional."""

    def __init__(self) -> None:
        self._last_run_time = 0.0

    @property
    def name(self) -> str:
        return "moondream"

    def process(self, context: dict[str, Any]) -> None:
        frame = context.get("frame") or {}
        events = context.setdefault("events", [])

        use_real = (
            str(os.environ.get("MOONDREAM_USE_REAL", "0")).strip().lower() in ("1", "true", "yes")
        )
        model_id = (os.environ.get("MOONDREAM_MODEL_ID") or "vikhyatk/moondream2").strip()
        now = time.time()
        within_rate = (now - self._last_run_time) >= MOONDREAM_MIN_INTERVAL

        if use_real and within_rate:
            image = _load_image(frame)
            if image is not None:
                text = _caption_with_moondream(image, model_id)
                if text:
                    self._last_run_time = now
                    context["caption"] = {
                        "text": text,
                        "source": "moondream",
                        "frame_id": frame.get("id"),
                        "mock": False,
                    }
                    events.append({
                        "event_type": "video_caption",
                        "payload": {"text": text, "mock": False},
                    })
                    return

        # Stub path
        text, mock = _stub_caption(frame)
        context["caption"] = {
            "text": text,
            "source": "moondream_stub",
            "frame_id": frame.get("id"),
            "mock": mock,
        }
        events.append({
            "event_type": "video_caption",
            "payload": {"text": text, "mock": True},
        })
