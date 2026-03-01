"""
Tool executor processor – after Decision, run tool_request via MetaShift POST /api/tools/execute.
Emit tool_result and a follow-up agent_decision. Requires context['backend_base_url'].
Toggle: ENABLE_TOOL_EXECUTOR=1
"""

from typing import Any

import requests

from .base import Processor


def execute_tool_via_backend(base_url: str, tool_name: str, params: dict[str, Any]) -> dict[str, Any]:
    """POST /api/tools/execute. Returns { ok, result? } or { ok: False, error }."""
    url = f"{base_url.rstrip('/')}/api/tools/execute"
    try:
        r = requests.post(
            url,
            json={"tool_name": tool_name, "params": params or {}},
            headers={"Content-Type": "application/json"},
            timeout=10,
        )
        data = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
        if r.status_code == 200 and data.get("ok"):
            return {"ok": True, "result": data.get("result")}
        return {"ok": False, "error": data.get("error") or r.text or f"HTTP {r.status_code}"}
    except requests.RequestException as e:
        return {"ok": False, "error": str(e)}


class ToolExecutorProcessor(Processor):
    @property
    def name(self) -> str:
        return "tool_executor"

    def process(self, context: dict[str, Any]) -> None:
        events = context.get("events") or []
        base_url = context.get("backend_base_url") or ""
        if not base_url:
            return
        tool_requests = [e for e in events if e.get("event_type") == "tool_request"]
        if not tool_requests:
            return
        # Process the last tool_request from this run
        ev = tool_requests[-1]
        payload = ev.get("payload") or {}
        tool_name = payload.get("tool") or payload.get("tool_name")
        params = payload.get("params") or {}
        if not tool_name:
            return
        out = execute_tool_via_backend(base_url, tool_name, params)
        events.append({
            "event_type": "tool_result",
            "payload": {
                "tool_name": tool_name,
                "params": params,
                "ok": out.get("ok", False),
                "result": out.get("result"),
                "error": out.get("error"),
            },
        })
        # Follow-up agent_decision explaining what happened
        if out.get("ok"):
            explanation = f"Tool {tool_name} completed successfully."
        else:
            explanation = f"Tool {tool_name} failed: {out.get('error', 'unknown')}."
        events.append({
            "event_type": "agent_decision",
            "payload": {
                "action": "tool_follow_up",
                "reason": explanation,
                "tool_name": tool_name,
                "tool_ok": out.get("ok", False),
            },
        })
