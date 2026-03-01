"""
YOLO stub processor – mock object detection. No webcam; uses frame id from context.
Emit: video_detection. Toggle: ENABLE_YOLO=1
"""

import random
from typing import Any

from .base import Processor

MOCK_BOXES = [
    {"x": 0.1, "y": 0.2, "w": 0.3, "h": 0.25, "label": "panel"},
    {"x": 0.5, "y": 0.1, "w": 0.2, "h": 0.15, "label": "indicator"},
    {"x": 0.7, "y": 0.6, "w": 0.25, "h": 0.3, "label": "gauge"},
    {"x": 0.0, "y": 0.7, "w": 0.4, "h": 0.2, "label": "chart"},
]


class YoloStubProcessor(Processor):
    @property
    def name(self) -> str:
        return "yolo_stub"

    def process(self, context: dict[str, Any]) -> None:
        frame = context.get("frame") or {}
        n = random.randint(1, min(3, len(MOCK_BOXES)))
        boxes = random.sample(MOCK_BOXES, n)
        detections = {
            "boxes": boxes,
            "labels": [b["label"] for b in boxes],
            "source": "yolo_stub",
            "frame_id": frame.get("id"),
            "mock": True,
        }
        context.setdefault("detections", []).append(detections)
        events = context.setdefault("events", [])
        events.append({
            "event_type": "video_detection",
            "payload": {
                "boxes": boxes,
                "labels": detections["labels"],
                "source": "yolo_stub",
                "mock": True,
            },
        })
