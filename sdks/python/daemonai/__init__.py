import atexit
import json
import os
import sys
import threading
import traceback
import urllib.request
from typing import Any, Literal, Optional

DAEMONAI_URL = os.environ.get("DAEMONAI_URL", "http://127.0.0.1:9077/ingest")
_DEBUG = bool(os.environ.get("DAEMONAI_DEBUG"))
_pending: list[threading.Thread] = []


def _flush() -> None:
    """Join all pending send threads on process exit."""
    for t in _pending:
        t.join(timeout=3)
    _pending.clear()


atexit.register(_flush)


def _post(body: dict[str, Any]) -> None:
    """Fire-and-forget HTTP POST in a background thread. Flushed on exit."""
    def _do_post() -> None:
        try:
            req = urllib.request.Request(
                DAEMONAI_URL,
                data=json.dumps(body).encode(),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            urllib.request.urlopen(req, timeout=2)
        except Exception as exc:
            if _DEBUG:
                print(f"[daemonai] {exc}", file=sys.stderr)

    t = threading.Thread(target=_do_post, daemon=True)
    _pending.append(t)
    t.start()


def send(
    data: Any,
    *,
    severity: Literal["trace", "debug", "info", "warn", "error"] = "debug",
    kind: Optional[Literal["log", "query", "http", "exception", "metric", "state_snapshot", "custom"]] = None,
    channel: Optional[str] = None,
    app: Optional[str] = None,
) -> None:
    frame = sys._getframe(1)

    body: dict[str, Any] = {
        "data": {"message": data} if isinstance(data, str) else data,
        "severity": severity,
        "app": app or "python",
        "file": frame.f_code.co_filename,
        "line": frame.f_lineno,
    }
    func_name = frame.f_code.co_name
    if func_name != "<module>":
        body["function"] = func_name
    if kind:
        body["kind"] = kind
    if channel:
        body["channel"] = channel

    _post(body)


def log(message: str, severity: Literal["trace", "debug", "info", "warn", "error"] = "info", **kwargs: Any) -> None:
    send({"message": message}, severity=severity, **kwargs)


def warn(message: str, **kwargs: Any) -> None:
    send({"message": message}, severity="warn", **kwargs)


def error(message: str, **kwargs: Any) -> None:
    send({"message": message}, severity="error", **kwargs)


def query(sql: str, duration_ms: float, **kwargs: Any) -> None:
    send({"sql": sql, "duration_ms": duration_ms}, kind="query", **kwargs)


def exception(exc: BaseException, **kwargs: Any) -> None:
    send(
        {"message": str(exc), "trace": "".join(traceback.format_exception(exc))},
        kind="exception",
        severity="error",
        **kwargs,
    )
