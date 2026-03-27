# DaemonAI SDK for PHP

Replace `dd()` with something your AI agent actually reads.

One function call anywhere in your PHP application -- Laravel, Symfony, vanilla -- and your AI coding agent sees the runtime data instantly. No browser tab. No log file. The agent queries DaemonAI's MCP tools and gets structured observations: your dump data, SQL queries, exceptions, whatever you send.

```php
require_once 'vendor/autoload.php';

// Global functions -- quick and easy
daemonai_log('order processed: #' . $order->id);
daemonai_query('SELECT * FROM orders WHERE status = ?', 4.7);
daemonai_exception($e);

// Or use the namespaced class directly
use DaemonAI\Daemon;

Daemon::log('order processed: #' . $order->id);
Daemon::query('SELECT * FROM orders WHERE status = ?', 4.7);
Daemon::exception($e);
```

## Requirements

- PHP 8.1+
- DaemonAI daemon running (`daemonai install` or `daemonai serve`)
- `allow_url_fopen` enabled (PHP default)

## Install

```bash
composer require daemonai/sdk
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

The SDK provides two equivalent APIs: global functions and a namespaced class. Both capture file path, line number, and calling function automatically via `debug_backtrace`.

### Global functions

```php
// String becomes { "message": "..." }
daemonai('cache cleared');

// Array/object sent as-is
daemonai(['users_online' => 47, 'queue_depth' => 12]);

// With severity, kind, and channel
daemonai(['latency_p99' => 240], 'warn', 'metric');
daemonai(['event' => 'deploy'], 'info', 'custom', 'deploys');

// With app name (identifies this source)
daemonai($request->all(), 'debug', null, null, 'api-gateway');
```

### Class-based API

```php
use DaemonAI\Daemon;

Daemon::send('cache cleared');
Daemon::send(['users_online' => 47, 'queue_depth' => 12]);
Daemon::send(['latency_p99' => 240], 'warn', 'metric');
Daemon::send(['event' => 'deploy'], 'info', 'custom', 'deploys');
Daemon::send($request->all(), 'debug', null, null, 'api-gateway');
```

### Function signatures

```php
function daemonai(
    mixed   $data,
    string  $severity = 'debug',
    ?string $kind = null,
    ?string $channel = null,
    ?string $app = null
): void

// Equivalent static method
Daemon::send(
    mixed   $data,
    string  $severity = 'debug',
    ?string $kind = null,
    ?string $channel = null,
    ?string $app = null
): void
```

## Logging

```php
// Global functions
daemonai_log('user signed in');                    // severity: info
daemonai_log('rate limit approaching', 'warn');    // severity: warn
daemonai_warn('rate limit approaching');            // severity: warn
daemonai_error('connection pool exhausted');        // severity: error

// Class-based
Daemon::log('user signed in');                     // severity: info
Daemon::warn('rate limit approaching');            // severity: warn
Daemon::error('connection pool exhausted');         // severity: error
```

## SQL query tracking

Track every query your application runs. Your AI agent uses this to find N+1 patterns, slow queries, and missing indexes while it's writing the code that generates them.

```php
$start = microtime(true);
$users = DB::select('SELECT * FROM users WHERE active = 1');
daemonai_query(
    'SELECT * FROM users WHERE active = 1',
    (microtime(true) - $start) * 1000  // milliseconds
);
```

In Laravel, hook into the query listener:

```php
DB::listen(function (QueryExecuted $query) {
    daemonai_query($query->sql, $query->time, 'laravel');
});
```

Two lines. Every query your app executes now flows to the AI agent in real time.

## Exception capture

```php
try {
    $this->processPayment($order);
} catch (\Throwable $e) {
    daemonai_exception($e);
    // Captures: message, full stack trace
    throw $e;
}
```

Works with any `\Throwable` -- exceptions and errors alike.

For global exception capture in Laravel:

```php
// app/Exceptions/Handler.php
public function report(\Throwable $e): void
{
    daemonai_exception($e, 'laravel');
    parent::report($e);
}
```

## Custom observations

Use the base `daemonai()` function or `Daemon::send()` with the `kind` parameter:

```php
// HTTP exchange
daemonai(
    ['method' => 'POST', 'url' => '/api/checkout', 'status' => 502, 'duration_ms' => 1200],
    'error',
    'http'
);

// Metric
daemonai(['name' => 'queue_depth', 'value' => 342], 'debug', 'metric');

// State snapshot
daemonai(
    ['label' => 'cart_state', 'items' => $cart->items()->count(), 'total' => $cart->total],
    'debug',
    'state_snapshot'
);

// Custom channel
daemonai(
    ['event' => 'deploy', 'version' => '2.4.1'],
    'info',
    'custom',
    'deploys'
);
```

### Severity levels

`trace` | `debug` | `info` | `warn` | `error`

### Observation kinds

`log` | `query` | `http` | `exception` | `metric` | `state_snapshot` | `custom`

## Configuration

### Daemon endpoint

Set the `DAEMONAI_URL` environment variable:

```bash
DAEMONAI_URL=http://10.0.0.5:9077/ingest php artisan serve
```

Or in your `.env`:

```
DAEMONAI_URL=http://127.0.0.1:9077/ingest
```

Default: `http://127.0.0.1:9077/ingest`

### Failure behavior

If cURL is available, the SDK uses it. Otherwise it falls back to `file_get_contents`. Either way, if the daemon isn't running, your application continues without interruption. The 2-second timeout prevents connection hangs.

Zero dependencies. Zero performance impact when the daemon is down.

## Framework integration

### Laravel

Add the query listener and exception handler shown above. For dump debugging, replace `dd()` calls:

```php
// Before
dd($user->roles);

// After -- agent sees it, execution continues
daemonai($user->roles->toArray(), 'debug', null, null, 'laravel');
```

### Symfony

Register as a service or use directly in controllers:

```php
// In a controller
daemonai($request->request->all(), 'debug', null, null, 'symfony');
```

### Vanilla PHP

The SDK has no framework dependencies. Load it and go:

```php
require_once '/path/to/daemonai/src/functions.php';
daemonai('it works');
```

## How it works

Each call serializes your data as JSON and sends it to the daemon's `/ingest` endpoint. The SDK prefers cURL when available, falling back to `file_get_contents`. No Guzzle. No external dependencies.

The daemon normalizes the payload into a structured observation with file, line, function, severity, and kind metadata. AI agents query these through MCP tools.

The daemon runs locally. Data stays on your machine.

## Debugging

Set `DAEMONAI_DEBUG=1` to log SDK errors to stderr. Useful when observations aren't arriving:

```bash
DAEMONAI_DEBUG=1 php artisan serve
```

When enabled, failed HTTP requests print `[daemonai] <error message>` to stderr.
