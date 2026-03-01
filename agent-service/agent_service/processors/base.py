"""
Processor interface for the agent-service pipeline.
Processors read/write a shared context dict (frame, detections, caption, scene_state, events).
"""

from abc import ABC, abstractmethod
from typing import Any


class Processor(ABC):
    """Base class for pipeline processors. Toggle via env in pipeline."""

    @property
    @abstractmethod
    def name(self) -> str:
        """Processor identifier (e.g. 'yolo_stub')."""
        ...

    @abstractmethod
    def process(self, context: dict[str, Any]) -> None:
        """
        Run one step. Read from context (e.g. context['frame']) and
        write back (e.g. context['detections'], context['events'].append(...)).
        """
        ...
