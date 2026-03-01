"""
OpenAI provider – reason(scene_state) and optional caption(frame). Uses OPENAI_API_KEY.
If key missing, create_provider() returns None (use fallback).
"""

import json
import os
from typing import Any

import requests

from .types import ReasonResult


def _call_completion(prompt: str, api_key: str) -> str | None:
    try:
        r = requests.post(
            "https://api.openai.com/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": "gpt-4o-mini",
                "messages": [{"role": "user", "content": prompt}],
                "max_tokens": 300,
            },
            timeout=15,
        )
        if r.status_code != 200:
            return None
        data = r.json()
        content = (data.get("choices") or [{}])[0].get("message", {}).get("content")
        return content.strip() if isinstance(content, str) else None
    except requests.RequestException:
        return None


class OpenAIProvider:
    def __init__(self, api_key: str) -> None:
        self._key = api_key

    @property
    def name(self) -> str:
        return "openai"

    def fuse(self, detections_summary: dict[str, Any], caption_text: str) -> str | None:
        prompt = f"""Summarize in one sentence for a system dashboard: detections (labels: {detections_summary.get('labels', [])[:15]}, sources: {detections_summary.get('sources', [])}) and caption: "{caption_text[:150]}". Reply with only that one sentence, no JSON."""
        out = _call_completion(prompt, self._key)
        return out.strip() if out else None

    def reason(self, scene_state: dict[str, Any]) -> ReasonResult | None:
        summary = {
            "labels": (scene_state.get("labels") or [])[:5],
            "has_caption": bool(scene_state.get("caption")),
        }
        scene_summary = scene_state.get("summary") or f"labels={scene_state.get('labels', [])[:5]}, caption={bool(scene_state.get('caption'))}"
        prompt = f"""Based on this scene summary (from detections and caption), respond with exactly one JSON object (no markdown). Reference what you see in your reason.
- Either {{"type":"agent_decision","action":"observe"|"suggest_refresh"|"log_only","reason":"short explanation referencing detections/caption"}}
- Or {{"type":"tool_request","tool":"fallback_omni_to_cached_context"|"align_hypershift_priority_to_omni"|"set_workshift_degraded_mode","params":{{}}}}

Scene summary: {scene_summary}

Reply with only the JSON object."""
        out = _call_completion(prompt, self._key)
        if not out:
            return None
        try:
            obj = json.loads(out.strip().removeprefix("```json").removesuffix("```").strip())
            t = obj.get("type")
            if t == "agent_decision":
                return {
                    "type": "agent_decision",
                    "action": obj.get("action", "observe"),
                    "reason": obj.get("reason", ""),
                    "scene_state_summary": summary,
                }
            if t == "tool_request":
                return {
                    "type": "tool_request",
                    "tool": obj.get("tool", "fallback_omni_to_cached_context"),
                    "params": obj.get("params") or {},
                    "scene_state_summary": summary,
                }
        except (json.JSONDecodeError, TypeError):
            pass
        return None

    def caption(self, frame: dict[str, Any]) -> str | None:
        return None


def create_provider() -> OpenAIProvider | None:
    key = (os.environ.get("OPENAI_API_KEY") or "").strip()
    return OpenAIProvider(key) if key else None
