"""
Vision Agents sidecar – pluggable pipeline and input source.
Uses MockInputSource by default; StreamCallInputSource when ENABLE_STREAM_CALL=true.
Realtime session: UI starts via POST /api/agent/session/start; we poll GET session/status and join only when active.
"""

import os
import sys
import time

import requests

from .emitter import send_events
from .input_sources import get_input_source
from .pipeline import Pipeline

INTERVAL_SEC = 2.5
SESSION_POLL_INTERVAL = 8.0
DEFAULT_BACKEND = "http://localhost:3001"


def _session_active(base: str) -> bool:
    try:
        r = requests.get(f"{base.rstrip('/')}/api/agent/session/status", timeout=3)
        if r.status_code == 200:
            d = r.json()
            return bool(d.get("active"))
    except requests.RequestException:
        pass
    return False


def main() -> None:
    base = os.environ.get("METASHIFT_BACKEND_URL", DEFAULT_BACKEND).strip()
    input_source = get_input_source()
    pipeline = Pipeline()
    names = [p.name for p in pipeline.processors]
    print(f"[agent-service] input={input_source.name} pipeline={names}")
    print(f"[agent-service] Sending to {base}/api/agent/events every {INTERVAL_SEC}s")
    last_session_poll = 0.0
    while True:
        now = time.time()
        if hasattr(input_source, "join_call") and hasattr(input_source, "leave_call") and hasattr(input_source, "is_joined"):
            if now - last_session_poll >= SESSION_POLL_INTERVAL:
                last_session_poll = now
                if _session_active(base):
                    if not input_source.is_joined():
                        input_source.join_call()
                        print("[agent-service] session active – joined realtime stream", file=sys.stderr)
                else:
                    if input_source.is_joined():
                        input_source.leave_call()
                        print("[agent-service] session inactive – left realtime stream", file=sys.stderr)
        frame = input_source.get_frame()
        audio = input_source.get_audio()
        context = {
            "frame": frame,
            "audio": audio,
            "events": [],
            "backend_base_url": base,
        }
        pipeline.run(context)
        events = context.get("events") or []
        if events:
            ok = send_events(base, events)
            if ok:
                for ev in events:
                    print(f"[agent-service] sent {ev.get('event_type', '?')}")
            else:
                print("[agent-service] POST failed (backend reachable?)", file=sys.stderr)
        time.sleep(INTERVAL_SEC)


if __name__ == "__main__":
    main()
