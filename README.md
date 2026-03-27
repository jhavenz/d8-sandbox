# DaemonAI

A runtime observation layer for AI coding agents.

LLM coding assistants are blind to runtime. They can read files and run tests, but they can't see what happens when their code executes -- the SQL queries it generates, the HTTP responses the server returns, the console errors in the browser. The human is the feedback loop. DaemonAI eliminates that gap.

## How It Works

DaemonAI is a persistent daemon that sits between your applications, your browser, and your LLM agent. It collects runtime observations from two sources:

**Application telemetry** -- any running application pushes debug data via HTTP POST. PHP, Node, Python, anything that can send JSON.

**Browser observation** -- the daemon connects to Chrome via the DevTools Protocol and silently captures console output, network requests, and errors.

Both sources feed into a unified observation store. LLM agents query the store through MCP tools, getting structured answers about what the application is doing right now.

```
┌──────────────┐
│  Your App     │──POST──┐
│  (any lang)   │        │     ┌──────────────┐     ┌───────────┐
└──────────────┘        ├────▶│   DaemonAI    │────▶│ LLM Agent │
                         │     │   (daemon)    │     │ (Claude,  │
┌──────────────┐        │     └──────────────┘     │  Cursor)  │
│  Chrome       │──CDP───┘                          └───────────┘
└──────────────┘
```

## Quick Start

```bash
cargo install --path crates/daemon

# Start the daemon
daemonai --port 8080

# Start with Chrome observation
daemonai --port 8080 --chrome http://localhost:9222
```

### Send observations from your application

```bash
curl -X POST http://localhost:8080/ingest \
  -H "Content-Type: application/json" \
  -d '{"kind":"query","data":{"sql":"SELECT * FROM users","duration_ms":12.5},"severity":"info","app":"my-api"}'
```

Or from your application code:

```php
// PHP
@file_get_contents('http://localhost:8080/ingest', false, stream_context_create([
    'http' => ['method' => 'POST', 'header' => "Content-Type: application/json\r\n",
               'content' => json_encode(['kind' => 'exception', 'data' => ['message' => $e->getMessage()],
                   'severity' => 'error', 'file' => $e->getFile(), 'line' => $e->getLine()]),
               'timeout' => 1]]));
```

```javascript
// Node
fetch('http://localhost:8080/ingest', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ kind: 'log', data: { message: 'user created' }, severity: 'info', app: 'my-api' })
});
```

### Connect Chrome for browser observation

Start Chrome with the remote debugging port:

```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
  --remote-debugging-port=9222 \
  --user-data-dir="/tmp/chrome-debug-profile"
```

The daemon auto-discovers tabs and monitors console output + network requests. New tabs are picked up automatically every 5 seconds.

## MCP Tools

DaemonAI exposes 5 tools via the Model Context Protocol. Any MCP-compatible agent (Claude Code, Cursor, etc.) can use them.

### debug_observe

Query runtime observations with filtering.

```
Parameters:
  kinds          -- log, query, http_exchange, exception, state_snapshot, metric, custom
  severity_min   -- trace, debug, info, warn, error
  origins        -- "app:my-api", "browser", "browser:<tab_id>"
  text_match     -- substring search in observation data
  since_checkpoint -- only observations after this checkpoint
  limit          -- max results (default 50)
```

### debug_summary

Health snapshot: observation count, error rate, active channels, connected sources.

### debug_checkpoint

Mark current position. Subsequent `debug_observe` calls with `since_checkpoint` return only new data.

### debug_connections

List active data source connections (applications and browser tabs).

### debug_connect

Connect to a Chrome instance at runtime: `debug_connect({ chrome_endpoint: "http://localhost:9222" })`.

## Observation Types

Every observation has an origin, kind, severity, optional source location, and arbitrary JSON data.

| Kind | Structured Fields | Use Case |
|------|------------------|----------|
| `log` | -- | General logging |
| `query` | `sql`, `duration_ms` | Database queries |
| `http_exchange` | `method`, `url`, `status`, `duration_ms` | HTTP requests/responses |
| `exception` | `message`, `trace` | Caught/uncaught exceptions |
| `state_snapshot` | `label` | Variable dumps |
| `metric` | `name`, `value` | Numeric measurements |
| `custom` | `channel` | Anything else |

Severities: `trace`, `debug`, `info`, `warn`, `error`.

## Ingestion Protocol

`POST /ingest` accepts any JSON. Recognized fields are extracted; everything else becomes the data payload.

```json
{
  "kind": "query",
  "severity": "info",
  "app": "my-api",
  "file": "/src/UserRepository.php",
  "line": 42,
  "data": {
    "sql": "SELECT * FROM users WHERE id = ?",
    "duration_ms": 3.2
  }
}
```

If `kind` is omitted, the observation defaults to `log`. If `channel` is provided instead of `kind`, it wraps in `custom`. If `data` is omitted, the entire JSON body (minus meta fields) becomes the payload.

## Configuration

Layered configuration via [figment](https://docs.rs/figment): compiled defaults < TOML config file < environment variables < CLI args.

```toml
# ~/.config/daemonai/config.toml (Linux)
# ~/Library/Application Support/dev.daemonai.daemonai/config.toml (macOS)

version = 1

[server]
port = 8080
host = "127.0.0.1"

[storage]
retention = "1h"

[chrome]
auto_connect = false
endpoint = "http://localhost:9222"

[mcp]
stdio = true
```

Environment variables: `DAEMONAI_SERVER_PORT=9090`, `DAEMONAI_STORAGE_RETENTION=30m`, etc.

## Architecture

Six-crate Rust workspace:

```
crates/types/    shared types (Observation, Filter, Origin)
crates/store/    StateModel trait + SQLite WAL implementation
crates/ingest/   Axum HTTP ingestion endpoint
crates/chrome/   Chrome DevTools Protocol bridge
crates/mcp/      MCP tool server (rmcp)
crates/daemon/   binary entrypoint + configuration
```

Storage is behind the `StateModel` trait -- swappable to DuckDB or fjall without touching anything else. SQLite WAL mode gives concurrent reads during writes with zero configuration.

## Building

```bash
cargo build --release        # optimized binary
cargo test --workspace       # all tests
cargo run -p daemon -- -v    # debug logging
```

## License

MIT
