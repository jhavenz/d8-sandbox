# DaemonAI SDK for Rust

Instrument your Rust application so your AI coding agent sees the runtime.

Add `daemonai-sdk` to your `Cargo.toml` and call `daemonai_sdk::log("...")` anywhere. Your AI agent -- Claude, Copilot, Cursor -- queries the observation through DaemonAI's MCP tools and reacts to what your code is actually doing at runtime.

```rust
use daemonai_sdk::{log, warn, error, query};
use serde_json::json;

log("server started on port 8080");
query("SELECT * FROM orders WHERE status = 'pending'", 3.2);
error("connection pool exhausted");
```

## Requirements

- Rust 2024+
- DaemonAI daemon running (`daemonai install` or `daemonai serve`)

## Install

```toml
[dependencies]
daemonai-sdk = "0.1"
serde_json = "1"  # for json! macro
```

---

## Contents

- [Quick send](#quick-send)
- [Logging](#logging)
- [SQL query tracking](#sql-query-tracking)
- [Custom observations](#custom-observations)
- [The observe! macro](#the-observe-macro)
- [Blocking vs async](#blocking-vs-async)
- [Configuration](#configuration)
- [How it works](#how-it-works)
- [Debugging](#debugging)

---

## Quick send

The `send()` function takes a `serde_json::Value` and optional metadata.

```rust
use daemonai_sdk::send;
use serde_json::json;

// Structured data
send(json!({"users_online": 47, "cache_hit_rate": 0.92}), "debug", None, None, None)?;

// With kind and app name
send(
    json!({"latency_p99": 240}),
    "warn",
    Some("metric"),
    None,
    Some("api-gateway"),
)?;

// With a custom channel
send(
    json!({"event": "deploy", "version": "2.4.1"}),
    "info",
    Some("custom"),
    Some("deploys"),
    None,
)?;
```

### Signature

```rust
pub fn send(
    data: Value,
    severity: &str,
    kind: Option<&str>,
    channel: Option<&str>,
    app: Option<&str>,
) -> Result<(), Box<dyn std::error::Error>>
```

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `data` | `serde_json::Value` | required | Any JSON value |
| `severity` | `&str` | -- | `"trace"`, `"debug"`, `"info"`, `"warn"`, `"error"` |
| `kind` | `Option<&str>` | `None` | `"log"`, `"query"`, `"http"`, `"exception"`, `"metric"`, `"state_snapshot"`, `"custom"` |
| `channel` | `Option<&str>` | `None` | Custom channel name |
| `app` | `Option<&str>` | `None` | Application name (default: `"rust"`) |

## Logging

Three convenience functions:

```rust
use daemonai_sdk::{log, warn, error};

log("processing batch of 500 records");   // severity: info
warn("rate limit approaching: 480/500");  // severity: warn
error("disk write failed");               // severity: error
```

## SQL query tracking

```rust
use daemonai_sdk::query;
use std::time::Instant;

let start = Instant::now();
let rows = sqlx::query("SELECT * FROM users WHERE active = true")
    .fetch_all(&pool)
    .await?;
query("SELECT * FROM users WHERE active = true", start.elapsed().as_secs_f64() * 1000.0);
```

## Custom observations

Build any observation the daemon supports:

```rust
use daemonai_sdk::send;
use serde_json::json;

// HTTP exchange
send(
    json!({"method": "POST", "url": "/api/checkout", "status": 502, "duration_ms": 1200}),
    "error",
    Some("http"),
    None,
    None,
)?;

// Metric
send(json!({"name": "queue_depth", "value": 342}), "debug", Some("metric"), None, None)?;

// State snapshot
send(
    json!({"label": "model_state", "accuracy": 0.94, "epoch": 12}),
    "debug",
    Some("state_snapshot"),
    None,
    None,
)?;
```

## The observe! macro

Shorthand for `send()` that automatically captures `file!()` and `line!()` at the call site:

```rust
use daemonai_sdk::observe;
use serde_json::json;

observe!(json!({"event": "startup"}));                     // severity: debug
observe!(json!({"event": "shutdown"}), "info");            // severity: info
```

Unlike the convenience functions (`log`, `warn`, `error`, `query`), the macro embeds the source file path and line number into the observation. Use it when source location matters for debugging.

## Blocking vs async

The SDK ships with two feature flags:

| Feature | Transport | Runtime | Default |
|---------|-----------|---------|---------|
| `blocking` | `ureq` | None | Yes |
| `async` | `reqwest` | tokio | No |

### Blocking (default)

No async runtime needed. The HTTP call happens synchronously on the calling thread. Suitable for CLI tools, build scripts, and sync applications.

```toml
[dependencies]
daemonai-sdk = "0.1"
```

### Async

Uses `reqwest` and spawns the HTTP call on the tokio runtime. Suitable for async web servers.

```toml
[dependencies]
daemonai-sdk = { version = "0.1", default-features = false, features = ["async"] }
```

## Configuration

### Daemon endpoint

```bash
DAEMONAI_URL=http://10.0.0.5:9077/ingest cargo run
```

Default: `http://127.0.0.1:9077/ingest`

### Failure behavior

`send()` returns `Result<(), Box<dyn Error>>`. The convenience functions (`log`, `warn`, `error`, `query`) swallow errors silently. If the daemon is down, your application never panics from observation calls. The URL is read once from the environment via `LazyLock`.

## How it works

Each call serializes a `Payload` struct to JSON and POSTs it to the daemon's `/ingest` endpoint. Null fields are excluded from serialization via `skip_serializing_if`. The daemon normalizes it into a structured observation. AI agents query observations through MCP tools.

The daemon runs locally. Data stays on your machine.

## Debugging

Set `DAEMONAI_DEBUG=1` to log SDK errors to stderr. Useful when observations aren't arriving:

```bash
DAEMONAI_DEBUG=1 cargo run
```

When enabled, failed sends from convenience functions print `[daemonai] <error message>` to stderr.
