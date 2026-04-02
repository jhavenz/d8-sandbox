# Daemon8 SDK for PHP

Replace `dd()` with something your AI agent actually reads.

One function call anywhere in your PHP application -- Laravel, Symfony, vanilla -- and your AI coding agent sees the runtime data instantly. No browser tab. No log file. The agent queries Daemon8's MCP tools and gets structured observations: your dump data, SQL queries, exceptions, whatever you send.

```php
require_once 'vendor/autoload.php';

// Global functions -- quick and easy
daemon8_log('order processed: #' . $order->id);
daemon8_query('SELECT * FROM orders WHERE status = ?', 4.7);
daemon8_exception($e);

// Or use the namespaced class directly
use Daemon8\Daemon;

Daemon::log('order processed: #' . $order->id);
Daemon::query('SELECT * FROM orders WHERE status = ?', 4.7);
Daemon::exception($e);
```

## Requirements

- PHP 8.1+
- Daemon8 daemon running (`daemon8 install` or `daemon8 serve`)
- `allow_url_fopen` enabled (PHP default)

## Install

```bash
composer require daemon8/sdk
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
daemon8('cache cleared');

// Array/object sent as-is
daemon8(['users_online' => 47, 'queue_depth' => 12]);

// With severity, kind, and channel
daemon8(['latency_p99' => 240], 'warn', 'metric');
daemon8(['event' => 'deploy'], 'info', 'custom', 'deploys');

// With app name (identifies this source)
daemon8($request->all(), 'debug', null, null, 'api-gateway');
```

### Class-based API

```php
use Daemon8\Daemon;

Daemon::send('cache cleared');
Daemon::send(['users_online' => 47, 'queue_depth' => 12]);
Daemon::send(['latency_p99' => 240], 'warn', 'metric');
Daemon::send(['event' => 'deploy'], 'info', 'custom', 'deploys');
Daemon::send($request->all(), 'debug', null, null, 'api-gateway');
```

### Function signatures

```php
function daemon8(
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
daemon8_log('user signed in');                    // severity: info
daemon8_log('rate limit approaching', 'warn');    // severity: warn
daemon8_warn('rate limit approaching');            // severity: warn
daemon8_error('connection pool exhausted');        // severity: error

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
daemon8_query(
    'SELECT * FROM users WHERE active = 1',
    (microtime(true) - $start) * 1000  // milliseconds
);
```

In Laravel, hook into the query listener:

```php
DB::listen(function (QueryExecuted $query) {
    daemon8_query($query->sql, $query->time, 'laravel');
});
```

Two lines. Every query your app executes now flows to the AI agent in real time.

## Exception capture

```php
try {
    $this->processPayment($order);
} catch (\Throwable $e) {
    daemon8_exception($e);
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
    daemon8_exception($e, 'laravel');
    parent::report($e);
}
```

## Custom observations

Use the base `daemon8()` function or `Daemon::send()` with the `kind` parameter:

```php
// HTTP exchange
daemon8(
    ['method' => 'POST', 'url' => '/api/checkout', 'status' => 502, 'duration_ms' => 1200],
    'error',
    'http'
);

// Metric
daemon8(['name' => 'queue_depth', 'value' => 342], 'debug', 'metric');

// State snapshot
daemon8(
    ['label' => 'cart_state', 'items' => $cart->items()->count(), 'total' => $cart->total],
    'debug',
    'state_snapshot'
);

// Custom channel
daemon8(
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

Set the `DAEMON8_URL` environment variable:

```bash
DAEMON8_URL=http://10.0.0.5:9077/ingest php artisan serve
```

Or in your `.env`:

```
DAEMON8_URL=http://127.0.0.1:9077/ingest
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
daemon8($user->roles->toArray(), 'debug', null, null, 'laravel');
```

### Symfony

Register as a service or use directly in controllers:

```php
// In a controller
daemon8($request->request->all(), 'debug', null, null, 'symfony');
```

### Vanilla PHP

The SDK has no framework dependencies. Load it and go:

```php
require_once '/path/to/daemon8/src/functions.php';
daemon8('it works');
```

## How it works

Each call serializes your data as JSON and sends it to the daemon's `/ingest` endpoint. The SDK prefers cURL when available, falling back to `file_get_contents`. No Guzzle. No external dependencies.

The daemon normalizes the payload into a structured observation with file, line, function, severity, and kind metadata. AI agents query these through MCP tools.

The daemon runs locally. Data stays on your machine.

## Debugging

Set `DAEMON8_DEBUG=1` to log SDK errors to stderr. Useful when observations aren't arriving:

```bash
DAEMON8_DEBUG=1 php artisan serve
```

When enabled, failed HTTP requests print `[daemon8] <error message>` to stderr.
