"""
Fusion processor – merge detections + caption into scene_state; optionally use LLM to produce compact summary.
LLM runs at 1 FPS. Sends JSON summaries to provider, not raw frames. Decision consumes scene_state (with summary).
Toggle: ENABLE_FUSION=1
"""

import os
import time
from typing import Any

from ..providers import get_provider

from .base import Processor

# 1 FPS for LLM fusion
FUSION_LLM_INTERVAL = 1.0


def _build_detections_summary(detections_list: list) -> dict[str, Any]:
    """Compact JSON-friendly summary of detections (no raw pixels/frames)."""
    all_labels = []
    sources = []
    for d in detections_list:
        labels = d.get("labels") or []
        src = d.get("source", "unknown")
        all_labels.extend(labels)
        sources.append(src)
    return {
        "labels": all_labels[:30],
        "sources": list(dict.fromkeys(sources)),
        "count": sum(len(d.get("boxes") or []) for d in detections_list),
    }


def _deterministic_summary(detections_summary: dict[str, Any], caption_text: str) -> str:
    """Fallback when LLM not used or rate-limited."""
    labels = detections_summary.get("labels") or []
    sources = detections_summary.get("sources") or []
    parts = [f"Detections ({len(labels)}): {', '.join(labels[:10])}"]
    if sources:
        parts.append(f"sources: {', '.join(sources)}")
    if caption_text:
        parts.append(f"Caption: {caption_text[:200]}")
    return ". ".join(parts)


class FusionProcessor(Processor):
    """Merge YOLO/Roboflow detections + Moondream caption into scene_state; optional LLM fuse at 1 FPS."""

    def __init__(self) -> None:
        self._last_llm_time = 0.0

    @property
    def name(self) -> str:
        return "fusion"

    def process(self, context: dict[str, Any]) -> None:
        detections_list = context.get("detections") or []
        caption = context.get("caption")
        frame = context.get("frame") or {}

        caption_text = caption.get("text") if isinstance(caption, dict) else (caption or "")
        detections_summary = _build_detections_summary(detections_list)

        all_boxes = []
        all_labels = []
        sources = []
        for d in detections_list:
            boxes = d.get("boxes") or []
            labels = d.get("labels") or []
            src = d.get("source", "unknown")
            all_boxes.extend(boxes)
            all_labels.extend(labels)
            sources.append(src)

        use_llm = str(os.environ.get("FUSION_USE_LLM", "0")).strip().lower() in ("1", "true", "yes")
        now = time.time()
        within_rate = (now - self._last_llm_time) >= FUSION_LLM_INTERVAL

        summary = None
        if use_llm and within_rate:
            provider = get_provider()
            summary = provider.fuse(detections_summary, caption_text)
            if summary:
                self._last_llm_time = now
        if summary is None:
            summary = _deterministic_summary(detections_summary, caption_text)

        scene_state = {
            "frame_id": frame.get("id"),
            "boxes": all_boxes,
            "labels": all_labels,
            "sources": list(dict.fromkeys(sources)),
            "caption": caption_text,
            "caption_source": caption.get("source") if isinstance(caption, dict) else None,
            "summary": summary,
            "mock": any(d.get("mock") for d in detections_list) or (isinstance(caption, dict) and caption.get("mock")),
        }
        context["scene_state"] = scene_state
