"""
Deterministic fallback when no API keys are set. No external calls.
"""

import random
from typing import Any

from .types import ReasonResult

MOCK_DECISIONS = [
    {"action": "observe", "reason": "No intervention needed"},
    {"action": "suggest_refresh", "reason": "Stale context detected"},
    {"action": "log_only", "reason": "Telemetry within norms"},
]
MOCK_TOOLS = [
    {"tool": "fallback_omni_to_cached_context", "params": {}},
    {"tool": "align_hypershift_priority_to_omni", "params": {"omni_priority": 1}},
    {"tool": "set_workshift_degraded_mode", "params": {}},
]


def _summary(state: dict[str, Any]) -> dict[str, Any]:
    return {
        "labels": (state.get("labels") or [])[:5],
        "has_caption": bool(state.get("caption")),
    }


class FallbackProvider:
    """Deterministic reasoning when no provider API key is set."""

    @property
    def name(self) -> str:
        return "fallback"

    def reason(self, scene_state: dict[str, Any]) -> ReasonResult:
        summary = _summary(scene_state)
        choice = random.choices(
            ["agent_decision", "tool_request"],
            weights=[2, 1],
            k=1,
        )[0]
        if choice == "agent_decision":
            d = random.choice(MOCK_DECISIONS)
            return {
                "type": "agent_decision",
                "action": d["action"],
                "reason": d["reason"],
                "scene_state_summary": summary,
                "mock": True,
            }
        t = random.choice(MOCK_TOOLS)
        return {
            "type": "tool_request",
            "tool": t["tool"],
            "params": t["params"],
            "scene_state_summary": summary,
            "mock": True,
        }

    def fuse(self, detections_summary: dict[str, Any], caption_text: str) -> str:
        labels = detections_summary.get("labels") or []
        sources = detections_summary.get("sources") or []
        parts = [f"Detections ({len(labels)}): {', '.join(labels[:10])}"]
        if sources:
            parts.append(f"sources: {', '.join(sources)}")
        if caption_text:
            parts.append(f"Caption: {caption_text[:200]}")
        return ". ".join(parts)

    def caption(self, frame: dict[str, Any]) -> str | None:
        return None
