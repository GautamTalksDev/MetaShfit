"""
Input sources for the agent-service pipeline. Frame and audio come from the active source.
"""

from .base import InputSource
from .mock import MockInputSource
from .stream_call import StreamCallInputSource
from .factory import get_input_source

__all__ = [
    "InputSource",
    "MockInputSource",
    "StreamCallInputSource",
    "get_input_source",
]
