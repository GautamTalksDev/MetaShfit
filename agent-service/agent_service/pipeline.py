"""
Pluggable processor pipeline. Runs enabled processors in order; each reads/writes shared context.
Processors are toggled via env: ENABLE_YOLO, ENABLE_ROBOFLOW, ENABLE_MOONDREAM, ENABLE_FUSION, ENABLE_DECISION.
"""

import os
import time
from typing import Any

from .processors.base import Processor
from .processors.yolo_processor import YoloProcessor
from .processors.roboflow_processor import RoboflowProcessor
from .processors.moondream_processor import MoondreamProcessor
from .processors.fusion import FusionProcessor
from .processors.decision import DecisionProcessor
from .processors.tool_executor import ToolExecutorProcessor


def _env_enabled(name: str, default: bool = True) -> bool:
    key = f"ENABLE_{name.upper()}"
    val = os.environ.get(key, "1" if default else "0")
    return str(val).strip().lower() in ("1", "true", "yes")


class Pipeline:
    """Runs a sequence of processors. Context holds frame, detections, caption, scene_state, events."""

    def __init__(self) -> None:
        self._processors: list[Processor] = []
        self._build_chain()

    def _build_chain(self) -> None:
        if _env_enabled("yolo"):
            self._processors.append(YoloProcessor())
        if _env_enabled("roboflow"):
            self._processors.append(RoboflowProcessor())
        if _env_enabled("moondream"):
            self._processors.append(MoondreamProcessor())
        if _env_enabled("fusion"):
            self._processors.append(FusionProcessor())
        if _env_enabled("decision"):
            self._processors.append(DecisionProcessor())
        if _env_enabled("tool_executor"):
            self._processors.append(ToolExecutorProcessor())

    @property
    def processors(self) -> list[Processor]:
        return list(self._processors)

    def run(self, context: dict[str, Any]) -> None:
        """Run each enabled processor in order. Mutates context (events, scene_state, etc.)."""
        for p in self._processors:
            p.process(context)


def make_mock_frame() -> dict[str, Any]:
    """Mock frame (no webcam). Use in MOCK mode."""
    return {
        "id": f"mock_{int(time.time() * 1000)}",
        "ts": time.time(),
        "mock": True,
    }


def make_mock_audio() -> dict[str, Any]:
    """Mock audio chunk (no mic). Use in MOCK mode."""
    return {
        "id": f"audio_{int(time.time() * 1000)}",
        "mock": True,
    }
