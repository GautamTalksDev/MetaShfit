"""
Decision processor – turn scene_state (fused summary) into agent_decision or tool_request via LLM.
Uses env PROVIDER=openai|gemini|claude; fallback when no key or on failure. LLM at 1 FPS.
Toggle: ENABLE_DECISION=1
"""

import os
import time
from typing import Any

from ..providers import get_provider
from ..providers.fallback import FallbackProvider

from .base import Processor

# 1 FPS for LLM decision
DECISION_LLM_INTERVAL = 1.0


class DecisionProcessor(Processor):
    def __init__(self) -> None:
        self._fallback = FallbackProvider()
        self._last_llm_time = 0.0

    @property
    def name(self) -> str:
        return "decision"

    def process(self, context: dict[str, Any]) -> None:
        scene_state = context.get("scene_state") or {}
        events = context.setdefault("events", [])

        use_llm = str(os.environ.get("DECISION_USE_LLM", "1")).strip().lower() in ("1", "true", "yes")
        now = time.time()
        within_rate = (now - self._last_llm_time) >= DECISION_LLM_INTERVAL

        result = None
        if use_llm and within_rate:
            provider = get_provider()
            result = provider.reason(scene_state)
            if result is not None:
                self._last_llm_time = now
        if result is None:
            result = self._fallback.reason(scene_state)

        provider = get_provider()
        summary_payload = result.get("scene_state_summary") or {}
        if scene_state.get("summary"):
            summary_payload = {**summary_payload, "summary": scene_state.get("summary")}
        if result.get("type") == "tool_request":
            events.append({
                "event_type": "tool_request",
                "payload": {
                    "tool": result.get("tool", "fallback_omni_to_cached_context"),
                    "params": result.get("params") or {},
                    "scene_state_summary": summary_payload,
                    "mock": result.get("mock", False),
                    "provider": provider.name,
                },
            })
        else:
            events.append({
                "event_type": "agent_decision",
                "payload": {
                    "action": result.get("action", "observe"),
                    "reason": result.get("reason", ""),
                    "scene_state_summary": summary_payload,
                    "mock": result.get("mock", False),
                    "provider": provider.name,
                },
            })
