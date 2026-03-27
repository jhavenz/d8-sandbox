# DaemonAI SDK for JavaScript

Your AI coding agent can't see your runtime. This SDK changes that.

Drop a one-liner anywhere in your Node.js application and your AI agent -- Claude, Copilot, Cursor -- sees it instantly through DaemonAI's MCP tools. Logs, SQL queries, exceptions, custom metrics. Zero configuration. No dashboard to check. The agent reads it directly.

```js
// ESM
import daemonai from "daemonai";

// CommonJS
const daemonai = require("daemonai");

daemonai.log("user signed in");
daemonai.query("SELECT * FROM orders WHERE user_id = ?", 3.2);
daemonai.error("payment gateway timeout");
```

Your AI agent sees these observations in real time via `debug_observe`. It reacts to your runtime -- not just your source code.

## Requirements

- Node.js 18+ (uses native `fetch`)
- DaemonAI daemon running (`daemonai install` or `daemonai serve`)

## Install

```bash
npm install daemonai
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
import daemonai from "daemonai";

// CommonJS
const daemonai = require("daemonai");

// String becomes { message: "..." }
daemonai("server started on port 3000");

// Object is sent as-is
daemonai({ users_online: 47, cache_hit_rate: 0.92 });

// With options
daemonai({ latency_p99: 240 }, { kind: "metric", severity: "warn", app: "api" });
```

Every call automatically captures the file path and line number from the call site. The daemon stores it alongside your data.

## Logging

Three severity shortcuts that mirror `console.log`, `console.warn`, `console.error`:

```js
daemonai.log("processing batch of 500 records");  // severity: info
daemonai.warn("rate limit approaching: 480/500");  // severity: warn
daemonai.error("connection pool exhausted");        // severity: error
```

All three accept an options object as a second argument:

```js
daemonai.log("cache miss", { app: "redis-proxy", channel: "cache" });
```

## SQL query tracking

Track queries with their execution time. Your AI agent uses this to spot N+1 queries, slow scans, and missing indexes -- without you describing the problem.

```js
const start = performance.now();
const rows = await db.query("SELECT * FROM users WHERE active = true");
daemonai.query("SELECT * FROM users WHERE active = true", performance.now() - start);
```

The daemon normalizes this into a structured `query` observation with the SQL and duration in milliseconds.

## Exception capture

Capture errors with their full stack trace:

```js
try {
  await processPayment(order);
} catch (err) {
  daemonai.exception(err);
  // err.message and err.stack are both captured
}
```

Works with any `Error` instance or plain string:

```js
daemonai.exception("something unexpected happened");
daemonai.exception(new TypeError("cannot read property 'id' of null"));
```

## Custom observations

The base function accepts any observation kind the daemon supports:

```js
// HTTP exchange
daemonai(
  { method: "POST", url: "/api/checkout", status: 502, duration_ms: 1200 },
  { kind: "http" }
);

// Metric
daemonai(
  { name: "queue_depth", value: 342 },
  { kind: "metric" }
);

// State snapshot
daemonai(
  { label: "cart_state", items: cart.items, total: cart.total },
  { kind: "state_snapshot" }
);

// Custom channel
daemonai(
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

Set the `DAEMONAI_URL` environment variable to change the daemon address:

```bash
DAEMONAI_URL=http://10.0.0.5:9077/ingest node app.js
```

Default: `http://127.0.0.1:9077/ingest`

### Failure behavior

Every call is fire-and-forget. If the daemon isn't running, the SDK silently drops the observation. Your application never blocks, never throws, never slows down. The 2-second timeout ensures abandoned connections don't leak.

## TypeScript

Full type definitions are included. Import works with both CommonJS and ESM:

```ts
import daemonai from "daemonai";

daemonai.log("typed and checked");
daemonai.query("SELECT 1", 0.1);
```

The `DaemonAIOptions` interface provides autocompletion for `kind`, `severity`, `channel`, and `app`.

## How it works

Each call serializes your data as JSON and POSTs it to the daemon's `/ingest` endpoint. The daemon normalizes the payload into a structured `Observation` and stores it in SQLite. AI agents query these observations through MCP tools (`debug_observe`, `debug_summary`).

Source location (file and line number) is captured from the call stack at each invocation. No source maps needed -- the SDK reads the raw V8 stack trace.

The daemon runs locally on your machine. Data never leaves localhost.

## Debugging

Set `DAEMONAI_DEBUG=1` to log SDK errors to stderr. Useful when observations aren't arriving and you want to see connection failures:

```bash
DAEMONAI_DEBUG=1 node app.js
```

When enabled, failed HTTP requests print `[daemonai] <error message>` to stderr.
