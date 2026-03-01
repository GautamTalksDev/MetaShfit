# Agent Service (Vision Agents sidecar)

Python sidecar that sends **synthetic** Vision Agent events to the MetaShift backend. Runs in **MOCK mode** without any API keys.

## Requirements

- Python 3.10+
- MetaShift backend running and reachable

## Setup

```bash
cd agent-service
python -m venv .venv
.venv\Scripts\activate   # Windows
# source .venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
```

## Configuration

| Env var | Description | Default |
|--------|-------------|--------|
| `METASHIFT_BACKEND_URL` | MetaShift backend base URL | `http://localhost:3001` |

## Run

```bash
python -m agent_service.main
```

The service will POST to `{METASHIFT_BACKEND_URL}/api/agent/events` every ~2.5 seconds with one mock event per request. Events are:

- **video_detection** – mock boxes/labels
- **video_caption** – mock caption text
- **agent_decision** – mock action/reason
- **tool_request** – optional mock tool + params

Events stream into the MetaShift dashboard in real time (live events panel + WebSocket).

## MOCK mode

No Vision API or API keys are used. All events are generated locally. To plug in a real Vision Agents SDK later, replace the emitter logic while keeping the same POST contract.
