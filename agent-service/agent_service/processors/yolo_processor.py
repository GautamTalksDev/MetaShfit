"""
YOLO processor – real YOLO (ultralytics) when YOLO_USE_REAL=1, else stub.
If local model is unavailable (not installed / load fails), fallback to stub.
Output: video_detection with boxes, labels, confidence.
"""

import base64
import os
import time
from io import BytesIO
from typing import Any

import requests

from .base import Processor

# Stub fallback when real not enabled or model unavailable
MOCK_BOXES = [
    {"x": 0.1, "y": 0.2, "w": 0.3, "h": 0.25, "label": "panel"},
    {"x": 0.5, "y": 0.1, "w": 0.2, "h": 0.15, "label": "indicator"},
    {"x": 0.7, "y": 0.6, "w": 0.25, "h": 0.3, "label": "gauge"},
    {"x": 0.0, "y": 0.7, "w": 0.4, "h": 0.2, "label": "chart"},
]

SAMPLE_IMAGE_URL = "https://storage.googleapis.com/cvdf-datasets/inference/example_image.jpg"

# 2 FPS max for real inference
YOLO_MIN_INTERVAL = 0.5

_model = None


def _stub_detection(frame: dict[str, Any]) -> tuple[list[dict], list[str], list[float], bool]:
    import random
    n = min(3, len(MOCK_BOXES))
    chosen = random.sample(MOCK_BOXES, n)
    boxes = [{"x": b["x"], "y": b["y"], "w": b["w"], "h": b["h"], "label": b["label"]} for b in chosen]
    labels = [b["label"] for b in chosen]
    confidences = [0.9] * len(boxes)
    return boxes, labels, confidences, True


def _load_image(frame: dict[str, Any]) -> "Any | None":
    """Get image as numpy or PIL for YOLO. Returns None on failure."""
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
    try:
        r = requests.get(SAMPLE_IMAGE_URL, timeout=10)
        if r.status_code == 200:
            return Image.open(BytesIO(r.content)).convert("RGB")
    except Exception:
        pass
    return None


def _predict_yolo(image: "Any", model_spec: str) -> tuple[list[dict], list[str], list[float]] | None:
    """Run YOLO on image. Returns (boxes, labels, confidences) normalized, or None on failure."""
    global _model
    try:
        from ultralytics import YOLO
    except ImportError:
        return None
    try:
        if _model is None:
            _model = YOLO(model_spec)
        results = _model(image, verbose=False)
        if not results:
            return None
        r0 = results[0]
        boxes_obj = r0.boxes
        if boxes_obj is None or boxes_obj.xyxyn is None:
            return None
        names = getattr(r0, "names", None) or getattr(_model, "names", {})
        if isinstance(names, list):
            names = {i: names[i] for i in range(len(names))} if names else {}
        xyxyn = boxes_obj.xyxyn
        conf = boxes_obj.conf
        cls = boxes_obj.cls
        # Handle tensor vs numpy
        if hasattr(xyxyn, "cpu"):
            xyxyn = xyxyn.cpu().numpy()
        if hasattr(conf, "cpu"):
            conf = conf.cpu().numpy()
        if hasattr(cls, "cpu"):
            cls = cls.cpu().numpy()
        if xyxyn.size == 0:
            return [], [], []
        if xyxyn.ndim == 1:
            xyxyn = xyxyn.reshape(1, -1)
        boxes = []
        labels = []
        confidences = []
        for i in range(len(xyxyn)):
            x1, y1, x2, y2 = float(xyxyn[i][0]), float(xyxyn[i][1]), float(xyxyn[i][2]), float(xyxyn[i][3])
            c = float(conf[i]) if i < len(conf) else 0.0
            cl = int(cls[i]) if i < len(cls) else 0
            label = names.get(cl, str(cl))
            boxes.append({
                "x": round(x1, 4),
                "y": round(y1, 4),
                "w": round(x2 - x1, 4),
                "h": round(y2 - y1, 4),
                "label": label,
            })
            labels.append(label)
            confidences.append(round(c, 4))
        return boxes, labels, confidences
    except Exception:
        return None


class YoloProcessor(Processor):
    """Real YOLO when YOLO_USE_REAL=1 and model available; else stub. Optional."""

    def __init__(self) -> None:
        self._last_run_time = 0.0

    @property
    def name(self) -> str:
        return "yolo"

    def process(self, context: dict[str, Any]) -> None:
        frame = context.get("frame") or {}
        events = context.setdefault("events", [])
        detections_list = context.setdefault("detections", [])

        use_real = str(os.environ.get("YOLO_USE_REAL", "0")).strip().lower() in ("1", "true", "yes")
        model_spec = (os.environ.get("YOLO_MODEL") or "yolov8n.pt").strip()
        now = time.time()
        within_rate = (now - self._last_run_time) >= YOLO_MIN_INTERVAL

        if use_real and within_rate:
            image = _load_image(frame)
            if image is not None:
                out = _predict_yolo(image, model_spec)
                if out is not None:
                    boxes, labels, confidences = out
                    self._last_run_time = now
                    source = "yolo"
                    det = {
                        "boxes": boxes,
                        "labels": labels,
                        "confidence": confidences,
                        "source": source,
                        "frame_id": frame.get("id"),
                        "mock": False,
                    }
                    detections_list.append(det)
                    events.append({
                        "event_type": "video_detection",
                        "payload": {
                            "boxes": boxes,
                            "labels": labels,
                            "confidence": confidences,
                            "source": source,
                            "mock": False,
                        },
                    })
                    return

        # Stub path
        boxes, labels, confidences, mock = _stub_detection(frame)
        source = "yolo_stub"
        det = {
            "boxes": boxes,
            "labels": labels,
            "confidence": confidences,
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
                "confidence": confidences,
                "source": source,
                "mock": True,
            },
        })
