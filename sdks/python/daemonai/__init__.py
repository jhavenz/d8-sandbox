import inspect
import json
import os
import traceback
import urllib.request
from typing import Any, Optional

DAEMONAI_URL = os.environ.get("DAEMONAI_URL", "http://127.0.0.1:9077/ingest")


def send(
    data: Any,
    *,
    severity: str = "debug",
    kind: Optional[str] = None,
    channel: Optional[str] = None,
    app: Optional[str] = None,
) -> None:
    frame = inspect.stack()[1]

    body: dict[str, Any] = {
        "data": {"message": data} if isinstance(data, str) else data,
        "severity": severity,
        "app": app or "python",
        "file": frame.filename,
        "line": frame.lineno,
    }
    if frame.function != "<module>":
        body["function"] = frame.function
    if kind:
        body["kind"] = kind
    if channel:
        body["channel"] = channel

    try:
        req = urllib.request.Request(
            DAEMONAI_URL,
            data=json.dumps(body).encode(),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        urllib.request.urlopen(req, timeout=2)
    except Exception:
        pass


def log(message: str, severity: str = "info", **kwargs: Any) -> None:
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
