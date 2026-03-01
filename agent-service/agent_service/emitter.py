"""
Vision Agents sidecar – mock event emitter.
POSTs synthetic events to MetaShift backend /api/agent/events.
No API keys required in MOCK mode.
"""

import random
import time
from typing import Any

import requests

ALLOWED_TYPES = ("video_detection", "video_caption", "agent_decision", "tool_request")

MOCK_BOXES = [
    {"x": 0.1, "y": 0.2, "w": 0.3, "h": 0.25, "label": "panel"},
    {"x": 0.5, "y": 0.1, "w": 0.2, "h": 0.15, "label": "indicator"},
    {"x": 0.7, "y": 0.6, "w": 0.25, "h": 0.3, "label": "gauge"},
]
MOCK_CAPTIONS = [
    "Dashboard view with system metrics.",
    "Health panel showing three systems.",
    "Conflict alert and resolution controls visible.",
]
MOCK_DECISIONS = [
    {"action": "observe", "reason": "No intervention needed"},
    {"action": "suggest_refresh", "reason": "Stale context detected"},
    {"action": "log_only", "reason": "Telemetry within norms"},
]
MOCK_TOOLS = [
    {"tool": "fallback_omni_to_cached_context", "params": {}},
    {"tool": "align_hypershift_priority_to_omni", "params": {"omni_priority": 1}},
]


def _mock_video_detection() -> dict[str, Any]:
    n = random.randint(1, 3)
    boxes = random.sample(MOCK_BOXES, min(n, len(MOCK_BOXES)))
    return {
        "event_type": "video_detection",
        "payload": {
            "boxes": boxes,
            "labels": [b["label"] for b in boxes],
            "mock": True,
        },
    }


def _mock_video_caption() -> dict[str, Any]:
    return {
        "event_type": "video_caption",
        "payload": {
            "text": random.choice(MOCK_CAPTIONS),
            "mock": True,
        },
    }


def _mock_agent_decision() -> dict[str, Any]:
    d = random.choice(MOCK_DECISIONS)
    return {
        "event_type": "agent_decision",
        "payload": {**d, "mock": True},
    }


def _mock_tool_request() -> dict[str, Any]:
    t = random.choice(MOCK_TOOLS)
    return {
        "event_type": "tool_request",
        "payload": {**t, "mock": True},
    }


def generate_mock_event() -> dict[str, Any]:
    choice = random.choices(
        ["video_detection", "video_caption", "agent_decision", "tool_request"],
        weights=[40, 30, 20, 10],
        k=1,
    )[0]
    if choice == "video_detection":
        return _mock_video_detection()
    if choice == "video_caption":
        return _mock_video_caption()
    if choice == "agent_decision":
        return _mock_agent_decision()
    return _mock_tool_request()


def send_events(base_url: str, events: list[dict[str, Any]]) -> bool:
    url = f"{base_url.rstrip('/')}/api/agent/events"
    try:
        r = requests.post(
            url,
            json={"events": events},
            headers={"Content-Type": "application/json"},
            timeout=5,
        )
        return r.status_code == 200
    except requests.RequestException:
        return False
