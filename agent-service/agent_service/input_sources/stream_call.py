"""
StreamCallInputSource – optional. Joins a call only when explicitly requested; provides frames/audio to the pipeline.
Activate with ENABLE_STREAM_CALL=true. When not joined, returns mock frame/audio so the pipeline still runs.
"""

import time
from typing import Any

from .base import InputSource
from .mock import MockInputSource


class StreamCallInputSource(InputSource):
    """
    Stream call (e.g. WebRTC) input. Join only when explicitly requested via join_call().
    When joined, provides frames and audio chunks from the call; when not joined, falls back to mock.
    """

    def __init__(self) -> None:
        self._joined = False
        self._mock = MockInputSource()

    @property
    def name(self) -> str:
        return "stream_call"

    def join_call(self) -> None:
        """Explicitly join the call. No auto-join."""
        self._joined = True

    def leave_call(self) -> None:
        """Leave the call."""
        self._joined = False

    def is_joined(self) -> bool:
        return self._joined

    def get_frame(self) -> dict[str, Any]:
        if not self._joined:
            return self._mock.get_frame()
        # When joined: provide frame from stream (stub – plug real capture here)
        return {
            "id": f"stream_{int(time.time() * 1000)}",
            "ts": time.time(),
            "mock": False,
            "source": "stream_call",
        }

    def get_audio(self) -> dict[str, Any]:
        if not self._joined:
            return self._mock.get_audio()
        # When joined: provide audio chunk from stream (stub – plug real capture here)
        return {
            "id": f"audio_{int(time.time() * 1000)}",
            "mock": False,
            "source": "stream_call",
        }
