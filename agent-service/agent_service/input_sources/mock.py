"""
MockInputSource – default. Provides mock frame and audio; no device access.
"""

import time
from typing import Any

from .base import InputSource


class MockInputSource(InputSource):
    """Mock frame and audio generator. No webcam/mic."""

    @property
    def name(self) -> str:
        return "mock"

    def get_frame(self) -> dict[str, Any]:
        return {
            "id": f"mock_{int(time.time() * 1000)}",
            "ts": time.time(),
            "mock": True,
        }

    def get_audio(self) -> dict[str, Any]:
        return {
            "id": f"audio_{int(time.time() * 1000)}",
            "mock": True,
        }
