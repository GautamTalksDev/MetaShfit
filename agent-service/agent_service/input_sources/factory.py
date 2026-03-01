"""
Factory: return the active InputSource from env. MockInputSource by default; StreamCallInputSource when ENABLE_STREAM_CALL=true.
"""

import os

from .base import InputSource
from .mock import MockInputSource
from .stream_call import StreamCallInputSource


def get_input_source() -> InputSource:
    """Active input source. StreamCallInputSource only when ENABLE_STREAM_CALL=true."""
    if str(os.environ.get("ENABLE_STREAM_CALL", "false")).strip().lower() in ("1", "true", "yes"):
        return StreamCallInputSource()
    return MockInputSource()
