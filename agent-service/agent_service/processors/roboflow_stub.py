"""
Roboflow stub processor – mock object/region detection. No webcam; uses frame from context.
Emit: video_detection. Toggle: ENABLE_ROBOFLOW=1
"""

import random
from typing import Any

from .base import Processor

MOCK_REGIONS = [
    {"x": 0.15, "y": 0.25, "w": 0.35, "h": 0.22, "label": "panel"},
    {"x": 0.55, "y": 0.12, "w": 0.22, "h": 0.18, "label": "indicator"},
    {"x": 0.65, "y": 0.55, "w": 0.28, "h": 0.32, "label": "gauge"},
    {"x": 0.02, "y": 0.75, "w": 0.38, "h": 0.18, "label": "chart"},
]


class RoboflowStubProcessor(Processor):
    @property
    def name(self) -> str:
        return "roboflow_stub"

    def process(self, context: dict[str, Any]) -> None:
        frame = context.get("frame") or {}
        n = random.randint(1, min(3, len(MOCK_REGIONS)))
        regions = random.sample(MOCK_REGIONS, n)
        detections = {
            "boxes": regions,
            "labels": [r["label"] for r in regions],
            "source": "roboflow_stub",
            "frame_id": frame.get("id"),
            "mock": True,
        }
        context.setdefault("detections", []).append(detections)
        events = context.setdefault("events", [])
        events.append({
            "event_type": "video_detection",
            "payload": {
                "boxes": regions,
                "labels": detections["labels"],
                "source": "roboflow_stub",
                "mock": True,
            },
        })
