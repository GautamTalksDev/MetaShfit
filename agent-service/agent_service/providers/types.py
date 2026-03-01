"""
Common interfaces for provider adapters.
reason(scene_state) -> agent_decision or tool_request; optionally caption(frame) -> text.
"""

from abc import ABC, abstractmethod
from typing import Any, Protocol, TypedDict

import os


class AgentDecision(TypedDict, total=False):
    action: str
    reason: str
    scene_state_summary: dict[str, Any]
    mock: bool


class ToolRequest(TypedDict, total=False):
    tool: str
    tool_name: str
    params: dict[str, Any]
    scene_state_summary: dict[str, Any]
    mock: bool


class ReasonResult(TypedDict, total=False):
    """Result of reason(): either agent_decision or tool_request."""
    type: str  # "agent_decision" | "tool_request"
    action: str
    reason: str
    tool: str
    tool_name: str
    params: dict[str, Any]
    scene_state_summary: dict[str, Any]
    mock: bool


class Provider(Protocol):
    """Provider adapter: fuse detections+caption; reason from scene_state; optionally caption from frame."""

    @property
    def name(self) -> str:
        ...

    def fuse(self, detections_summary: dict[str, Any], caption_text: str) -> str | None:
        """Fuse detections + caption into a compact scene summary. None => use deterministic."""
        ...

    def reason(self, scene_state: dict[str, Any]) -> ReasonResult | None:
        """Return agent_decision or tool_request payload. None => use fallback."""
        ...

    def caption(self, frame: dict[str, Any]) -> str | None:
        """Optional: describe frame. None => use other caption source (e.g. stub)."""
        ...


def get_provider() -> "Provider":
    """Chosen provider via env PROVIDER=openai|gemini|claude; else fallback."""
    chosen = (os.environ.get("PROVIDER") or "").strip().lower()
    p = None
    if chosen == "openai":
        from . import openai_provider
        p = openai_provider.create_provider()
    elif chosen == "gemini":
        from . import gemini_provider
        p = gemini_provider.create_provider()
    elif chosen == "claude":
        from . import claude_provider
        p = claude_provider.create_provider()
    if p is not None:
        return p
    from .fallback import FallbackProvider
    return FallbackProvider()
