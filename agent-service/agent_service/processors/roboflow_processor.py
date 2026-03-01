"""
Roboflow processor – real inference when ROBOFLOW_API_KEY is set, else stub.
Runs real inference on sampled frames only (e.g. 2 FPS) to control latency/cost.
Output matches video_detection schema: boxes (x,y,w,h normalized), labels, source, mock.
"""

import os
import time
from typing import Any

import requests

from .base import Processor

# Stub fallback when no key or rate-limited
MOCK_REGIONS = [
    {"x": 0.15, "y": 0.25, "w": 0.35, "h": 0.22, "label": "panel"},
    {"x": 0.55, "y": 0.12, "w": 0.22, "h": 0.18, "label": "indicator"},
    {"x": 0.65, "y": 0.55, "w": 0.28, "h": 0.32, "label": "gauge"},
    {"x": 0.02, "y": 0.75, "w": 0.38, "h": 0.18, "label": "chart"},
]

# Sample image URL for MOCK mode when frame has no image (public, small)
SAMPLE_IMAGE_URL = "https://storage.googleapis.com/cvdf-datasets/inference/example_image.jpg"

# 2 FPS = run at most every 0.5s
ROBOFLOW_MIN_INTERVAL = 0.5


def _stub_detection(frame: dict[str, Any]) -> tuple[list[dict], list[str], bool]:
    import random
    n = min(3, len(MOCK_REGIONS))
    regions = random.sample(MOCK_REGIONS, n)
    boxes = [{"x": r["x"], "y": r["y"], "w": r["w"], "h": r["h"], "label": r["label"]} for r in regions]
    labels = [r["label"] for r in regions]
    return boxes, labels, True


def _predict_roboflow(api_key: str, model_id: str, image_url: str | None, image_base64: str | None) -> dict | None:
    """Call Roboflow hosted inference (V1: detect.roboflow.com). Returns raw JSON or None on failure."""
    if not model_id or "/" not in model_id:
        return None
    base = os.environ.get("ROBOFLOW_INFERENCE_URL", "https://detect.roboflow.com").rstrip("/")
    url = f"{base}/{model_id}"
    params = {"api_key": api_key}
    if image_url:
        params["image"] = image_url
    try:
        if image_base64:
            r = requests.post(
                url,
                params=params,
                data=image_base64,
                headers={"Content-Type": "application/json"},
                timeout=15,
            )
        else:
            r = requests.post(url, params=params, timeout=15)
        if r.status_code != 200:
            return None
        return r.json()
    except (requests.RequestException, ValueError):
        return None


def _roboflow_to_boxes(raw: dict, frame_id: Any) -> tuple[list[dict], list[str], bool]:
    """Convert Roboflow API response to video_detection schema: boxes (normalized x,y,w,h), labels. mock=False."""
    if isinstance(raw, list):
        preds = raw
        image = {}
    else:
        preds = raw.get("predictions") or raw.get("detections") or []
        image = raw.get("image") or {}
    if isinstance(image, list):
        image = image[0] if image else {}
    w = image.get("width") or 1
    h = image.get("height") or 1
    boxes = []
    labels = []
    for p in preds:
        label = p.get("class") or p.get("className") or "object"
        # Support xyxy (x1,y1,x2,y2) or center x,y + width, height (pixels or normalized)
        xyxy = p.get("xyxy")
        if xyxy and len(xyxy) >= 4:
            x1, y1, x2, y2 = float(xyxy[0]), float(xyxy[1]), float(xyxy[2]), float(xyxy[3])
            if w > 0 and h > 0 and x2 > x1 and y2 > y1:
                x_norm = x1 / w
                y_norm = y1 / h
                w_norm = (x2 - x1) / w
                h_norm = (y2 - y1) / h
            else:
                x_norm, y_norm, w_norm, h_norm = x1, y1, x2 - x1, y2 - y1
            boxes.append({"x": round(x_norm, 4), "y": round(y_norm, 4), "w": round(w_norm, 4), "h": round(h_norm, 4), "label": label})
            labels.append(label)
            continue
        cx = float(p.get("x", 0))
        cy = float(p.get("y", 0))
        pw = float(p.get("width", 0))
        ph = float(p.get("height", 0))
        if w <= 0 or h <= 0:
            continue
        # Already normalized (all <= 1)?
        if cx <= 1 and cy <= 1 and pw <= 1 and ph <= 1:
            x_norm = max(0, cx - pw / 2)
            y_norm = max(0, cy - ph / 2)
            w_norm = pw
            h_norm = ph
        else:
            x_norm = (cx - pw / 2) / w
            y_norm = (cy - ph / 2) / h
            w_norm = pw / w
            h_norm = ph / h
        boxes.append({"x": round(x_norm, 4), "y": round(y_norm, 4), "w": round(w_norm, 4), "h": round(h_norm, 4), "label": label})
        labels.append(label)
    return boxes, labels, False


class RoboflowProcessor(Processor):
    """Real Roboflow inference when ROBOFLOW_API_KEY set; sampled at ~2 FPS. Otherwise stub."""

    def __init__(self) -> None:
        self._last_run_time = 0.0

    @property
    def name(self) -> str:
        return "roboflow"

    def process(self, context: dict[str, Any]) -> None:
        frame = context.get("frame") or {}
        events = context.setdefault("events", [])
        detections_list = context.setdefault("detections", [])

        api_key = (os.environ.get("ROBOFLOW_API_KEY") or "").strip()
        model_id = (os.environ.get("ROBOFLOW_MODEL_ID") or "").strip() or "coco/1"

        now = time.time()
        use_real = bool(api_key) and (now - self._last_run_time) >= ROBOFLOW_MIN_INTERVAL

        if use_real:
            image_url = (frame.get("image_url") or frame.get("image")) if isinstance(frame.get("image"), str) else None
            image_base64 = frame.get("image_base64")
            if not image_url and not image_base64:
                image_url = SAMPLE_IMAGE_URL
            raw = _predict_roboflow(api_key, model_id, image_url if not image_base64 else None, image_base64)
            if raw is not None:
                boxes, labels, mock = _roboflow_to_boxes(raw, frame.get("id"))
                self._last_run_time = now
            else:
                boxes, labels, mock = _stub_detection(frame)
                mock = True
        else:
            boxes, labels, mock = _stub_detection(frame)

        source = "roboflow_stub" if mock else "roboflow"
        det = {
            "boxes": boxes,
            "labels": labels,
            "source": source,
            "frame_id": frame.get("id"),
            "mock": mock,
        }
        detections_list.append(det)
        events.append({
            "event_type": "video_detection",
            "payload": {
                "boxes": boxes,
                "labels": labels,
                "source": source,
                "mock": mock,
            },
        })
