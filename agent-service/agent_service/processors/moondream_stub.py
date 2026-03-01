"""
Moondream stub processor – mock image caption. No webcam; uses frame from context.
Emit: video_caption. Toggle: ENABLE_MOONDREAM=1
"""

import random
from typing import Any

from .base import Processor

MOCK_CAPTIONS = [
    "Dashboard view with system metrics.",
    "Health panel showing three systems.",
    "Conflict alert and resolution controls visible.",
    "Topology graph and live event stream.",
]


class MoondreamStubProcessor(Processor):
    @property
    def name(self) -> str:
        return "moondream_stub"

    def process(self, context: dict[str, Any]) -> None:
        frame = context.get("frame") or {}
        text = random.choice(MOCK_CAPTIONS)
        context["caption"] = {
            "text": text,
            "source": "moondream_stub",
            "frame_id": frame.get("id"),
            "mock": True,
        }
        events = context.setdefault("events", [])
        events.append({
            "event_type": "video_caption",
            "payload": {
                "text": text,
                "mock": True,
            },
        })
