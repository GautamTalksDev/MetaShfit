"""
InputSource interface: provides frames and optional audio chunks to the pipeline.
Implementations: MockInputSource (default), StreamCallInputSource (when ENABLE_STREAM_CALL=true).
"""

from abc import ABC, abstractmethod
from typing import Any


class InputSource(ABC):
    """Source of frame and audio for the pipeline. No auto-join; stream sources join only when requested."""

    @property
    @abstractmethod
    def name(self) -> str:
        """Source identifier (e.g. 'mock', 'stream_call')."""
        ...

    @abstractmethod
    def get_frame(self) -> dict[str, Any]:
        """Return the next frame (id, ts, optional image_url/image_base64/image_path)."""
        ...

    @abstractmethod
    def get_audio(self) -> dict[str, Any]:
        """Return the next audio chunk (id, optional raw)."""
        ...
