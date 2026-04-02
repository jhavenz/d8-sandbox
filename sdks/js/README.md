# Daemon8 SDK for JavaScript

Your AI coding agent can't see your runtime. This SDK changes that.

Drop a one-liner anywhere in your Node.js application and your AI agent -- Claude, Copilot, Cursor -- sees it instantly through Daemon8's MCP tools. Logs, SQL queries, exceptions, custom metrics. Zero configuration. No dashboard to check. The agent reads it directly.

```js
// ESM
import daemon8 from "daemon8";

// CommonJS
const daemon8 = require("daemon8");

daemon8.log("user signed in");
daemon8.query("SELECT * FROM orders WHERE user_id = ?", 3.2);
daemon8.error("payment gateway timeout");
```

Your AI agent sees these observations in real time via `debug_observe`. It reacts to your runtime -- not just your source code.

## Requirements

- Node.js 18+ (uses native `fetch`)
- Daemon8 daemon running (`daemon8 install` or `daemon8 serve`)

## Install

```bash
npm install daemon8
```

---

## Contents

- [Quick send](#quick-send)
- [Logging](#logging)
- [SQL query tracking](#sql-query-tracking)
- [Exception capture](#exception-capture)
- [Custom observations](#custom-observations)
- [Configuration](#configuration)
- [TypeScript](#typescript)
- [How it works](#how-it-works)
- [Debugging](#debugging)

---

## Quick send

The default export is a function. Pass it anything JSON-serializable. Works with both ESM and CommonJS:

```js
// ESM
import daemon8 from "daemon8";

// CommonJS
const daemon8 = require("daemon8");

// String becomes { message: "..." }
daemon8("server started on port 3000");

// Object is sent as-is
daemon8({ users_online: 47, cache_hit_rate: 0.92 });

// With options
daemon8({ latency_p99: 240 }, { kind: "metric", severity: "warn", app: "api" });
```

Every call automatically captures the file path and line number from the call site. The daemon stores it alongside your data.

## Logging

Three severity shortcuts that mirror `console.log`, `console.warn`, `console.error`:

```js
daemon8.log("processing batch of 500 records");  // severity: info
daemon8.warn("rate limit approaching: 480/500");  // severity: warn
daemon8.error("connection pool exhausted");        // severity: error
```

All three accept an options object as a second argument:

```js
daemon8.log("cache miss", { app: "redis-proxy", channel: "cache" });
```

## SQL query tracking

Track queries with their execution time. Your AI agent uses this to spot N+1 queries, slow scans, and missing indexes -- without you describing the problem.

```js
const start = performance.now();
const rows = await db.query("SELECT * FROM users WHERE active = true");
daemon8.query("SELECT * FROM users WHERE active = true", performance.now() - start);
```

The daemon normalizes this into a structured `query` observation with the SQL and duration in milliseconds.

## Exception capture

Capture errors with their full stack trace:

```js
try {
  await processPayment(order);
} catch (err) {
  daemon8.exception(err);
  // err.message and err.stack are both captured
}
```

Works with any `Error` instance or plain string:

```js
daemon8.exception("something unexpected happened");
daemon8.exception(new TypeError("cannot read property 'id' of null"));
```

## Custom observations

The base function accepts any observation kind the daemon supports:

```js
// HTTP exchange
daemon8(
  { method: "POST", url: "/api/checkout", status: 502, duration_ms: 1200 },
  { kind: "http" }
);

// Metric
daemon8(
  { name: "queue_depth", value: 342 },
  { kind: "metric" }
);

// State snapshot
daemon8(
  { label: "cart_state", items: cart.items, total: cart.total },
  { kind: "state_snapshot" }
);

// Custom channel
daemon8(
  { event: "deploy", version: "2.4.1", environment: "staging" },
  { channel: "deploys" }
);
```

### Options reference

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `kind` | string | `"log"` | Observation type: `log`, `query`, `http`, `exception`, `metric`, `state_snapshot`, `custom` |
| `severity` | string | `"debug"` | Severity level: `trace`, `debug`, `info`, `warn`, `error` |
| `channel` | string | -- | Custom channel name (used with `kind: "custom"`) |
| `app` | string | `"node"` | Application name (identifies this source in multi-app setups) |

## Configuration

### Daemon endpoint

Set the `DAEMON8_URL` environment variable to change the daemon address:

```bash
DAEMON8_URL=http://10.0.0.5:9077/ingest node app.js
```

Default: `http://127.0.0.1:9077/ingest`

### Failure behavior

Every call is fire-and-forget. If the daemon isn't running, the SDK silently drops the observation. Your application never blocks, never throws, never slows down. The 2-second timeout ensures abandoned connections don't leak.

## TypeScript

Full type definitions are included. Import works with both CommonJS and ESM:

```ts
import daemon8 from "daemon8";

daemon8.log("typed and checked");
daemon8.query("SELECT 1", 0.1);
```

The `Daemon8Options` interface provides autocompletion for `kind`, `severity`, `channel`, and `app`.

## How it works

Each call serializes your data as JSON and POSTs it to the daemon's `/ingest` endpoint. The daemon normalizes the payload into a structured `Observation` and stores it in SQLite. AI agents query these observations through MCP tools (`debug_observe`, `debug_summary`).

Source location (file and line number) is captured from the call stack at each invocation. No source maps needed -- the SDK reads the raw V8 stack trace.

The daemon runs locally on your machine. Data never leaves localhost.

## Debugging

Set `DAEMON8_DEBUG=1` to log SDK errors to stderr. Useful when observations aren't arriving and you want to see connection failures:

```bash
DAEMON8_DEBUG=1 node app.js
```

When enabled, failed HTTP requests print `[daemon8] <error message>` to stderr.
