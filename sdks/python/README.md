# DaemonAI SDK for Python

`print()` debugging that your AI agent actually sees.

Add a single import to any Python application -- Django, FastAPI, Flask, scripts -- and your AI coding agent gets structured runtime data through DaemonAI's MCP tools. Logs, SQL queries, exceptions with tracebacks, custom metrics. The agent reads them in real time while it's writing your code.

```python
import daemonai

daemonai.log("processing batch")
daemonai.query("SELECT * FROM users WHERE active = true", 3.2)
daemonai.exception(caught_error)
```

Zero dependencies beyond the standard library. Zero configuration.

## Requirements

- Python 3.9+
- DaemonAI daemon running (`daemonai install` or `daemonai serve`)

## Install

```bash
pip install daemonai
```

---

## Contents

- [Quick send](#quick-send)
- [Logging](#logging)
- [SQL query tracking](#sql-query-tracking)
- [Exception capture](#exception-capture)
- [Custom observations](#custom-observations)
- [Configuration](#configuration)
- [Framework integration](#framework-integration)
- [How it works](#how-it-works)
- [Debugging](#debugging)

---

## Quick send

The `send()` function accepts any JSON-serializable value.

```python
import daemonai

# String becomes {"message": "..."}
daemonai.send("cache cleared")

# Dict sent as-is
daemonai.send({"users_online": 47, "cache_hit_rate": 0.92})

# With metadata
daemonai.send(
    {"latency_p99": 240},
    kind="metric",
    severity="warn",
    app="api-gateway"
)
```

Every call captures the file path, line number, and function name from the call site via `sys._getframe()`.

### Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `data` | `Any` | required | Any JSON-serializable value. Strings become `{"message": "..."}`. |
| `severity` | `Literal["trace", "debug", "info", "warn", "error"]` | `"debug"` | Severity level |
| `kind` | `Literal["log", "query", "http", "exception", "metric", "state_snapshot", "custom"] \| None` | `None` | Observation type |
| `channel` | `str \| None` | `None` | Custom channel name |
| `app` | `str \| None` | `None` | Application name (default: `"python"`) |

All parameters except `data` are keyword-only.

## Logging

Three severity shortcuts:

```python
daemonai.log("order processed successfully")  # severity: info
daemonai.warn("disk usage at 89%")             # severity: warn
daemonai.error("failed to connect to redis")   # severity: error
```

All accept keyword arguments passed through to `send()`:

```python
daemonai.log("cache miss", app="redis-proxy", channel="cache")
```

## SQL query tracking

```python
import time

start = time.monotonic()
cursor.execute("SELECT * FROM orders WHERE created_at > %s", [cutoff])
daemonai.query("SELECT * FROM orders WHERE created_at > ?", (time.monotonic() - start) * 1000)
```

With SQLAlchemy:

```python
from sqlalchemy import event

@event.listens_for(engine, "after_cursor_execute")
def after_execute(conn, cursor, statement, parameters, context, executemany):
    daemonai.query(statement, context.execution_options.get("duration_ms", 0))
```

With Django:

```python
# settings.py -- log all queries
from django.db import connection

for query in connection.queries:
    daemonai.query(query["sql"], float(query["time"]) * 1000, app="django")
```

## Exception capture

Captures the exception message and full formatted traceback:

```python
try:
    process_payment(order)
except Exception as e:
    daemonai.exception(e)
    raise
```

The traceback is formatted with `traceback.format_exception()` -- the same output you see in the terminal, sent to the AI agent.

Global exception hook:

```python
import sys

def exception_hook(exc_type, exc_value, exc_tb):
    daemonai.exception(exc_value)
    sys.__excepthook__(exc_type, exc_value, exc_tb)

sys.excepthook = exception_hook
```

## Custom observations

```python
# HTTP exchange
daemonai.send(
    {"method": "POST", "url": "/api/checkout", "status": 502, "duration_ms": 1200},
    kind="http",
    severity="error"
)

# Metric
daemonai.send({"name": "queue_depth", "value": 342}, kind="metric")

# State snapshot
daemonai.send(
    {"label": "model_state", "accuracy": 0.94, "epoch": 12},
    kind="state_snapshot"
)

# Custom channel
daemonai.send(
    {"event": "deploy", "version": "2.4.1"},
    channel="deploys"
)
```

## Configuration

### Daemon endpoint

```bash
export DAEMONAI_URL=http://10.0.0.5:9077/ingest
python app.py
```

Default: `http://127.0.0.1:9077/ingest`

### Failure behavior

Every send runs in a background thread -- your application never blocks waiting for the daemon. An `atexit` handler flushes pending sends on process exit (3-second timeout per thread). If the daemon is down, threads fail silently and your application runs unaffected.

Zero external dependencies. Uses only `urllib.request`, `json`, `threading`, `sys`, and `traceback` from the standard library.

## Framework integration

### FastAPI / Starlette

```python
from fastapi import FastAPI, Request
import daemonai

app = FastAPI()

@app.middleware("http")
async def observe_requests(request: Request, call_next):
    import time
    start = time.monotonic()
    response = await call_next(request)
    daemonai.send(
        {"method": request.method, "url": str(request.url.path),
         "status": response.status_code, "duration_ms": (time.monotonic() - start) * 1000},
        kind="http", app="fastapi"
    )
    return response
```

### Django

Add the query logging from above and an exception middleware:

```python
class DaemonAIMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        return self.get_response(request)

    def process_exception(self, request, exception):
        daemonai.exception(exception)
```

### Scripts / CLI tools

Import and call. Nothing to configure:

```python
import daemonai
daemonai.log("script started")
# ... your code ...
daemonai.log("script finished", app="etl-job")
```

## How it works

Each call builds a JSON payload and POSTs it to the daemon's `/ingest` endpoint using `urllib.request` in a background thread. No requests library needed. The daemon normalizes it into a structured observation with source location, severity, and kind metadata.

Pending sends are flushed via `atexit` on process exit, so observations aren't lost during short-lived scripts.

AI agents query the daemon through MCP tools. The daemon runs locally. Data stays on your machine.

## Debugging

Set `DAEMONAI_DEBUG=1` to log SDK errors to stderr. Useful when observations aren't arriving:

```bash
DAEMONAI_DEBUG=1 python app.py
```

When enabled, failed HTTP requests print `[daemonai] <error message>` to stderr.
