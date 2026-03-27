# DaemonAI SDK for .NET

Give your AI coding agent eyes into your .NET runtime.

One static method call anywhere in your C# application -- ASP.NET, console app, Blazor, MAUI -- and your AI agent sees structured runtime data through DaemonAI's MCP tools. The SDK captures file path, line number, and method name automatically via compiler attributes. Zero reflection. Zero overhead.

```csharp
using DaemonAI;

Daemon.Log("order processed");
Daemon.Query("SELECT * FROM orders WHERE status = @s", 3.2);
Daemon.Exception(caughtError);
```

## Requirements

- .NET 8+
- DaemonAI daemon running (`daemonai install` or `daemonai serve`)

## Install

```bash
dotnet add package DaemonAI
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

`Daemon.Send()` accepts any object that `System.Text.Json` can serialize.

```csharp
using DaemonAI;

// String becomes { "message": "..." }
Daemon.Send("cache cleared");

// Anonymous object
Daemon.Send(new { users_online = 47, cache_hit_rate = 0.92 });

// With metadata
Daemon.Send(new { latency_p99 = 240 }, severity: "warn", kind: "metric", app: "api");

// With a custom channel
Daemon.Send(new { event = "deploy", version = "2.4.1" }, kind: "custom", channel: "deploys");
```

Source location is captured at compile time -- `[CallerFilePath]`, `[CallerLineNumber]`, `[CallerMemberName]`. No runtime reflection. No stack walk. All convenience methods (`Log`, `Warn`, `Error`, `Query`, `Exception`) correctly propagate caller info to `Send()`.

### Signature

```csharp
public static void Send(
    object data,
    string severity = "debug",
    string? kind = null,
    string? channel = null,
    string? app = null,
    [CallerFilePath] string? file = null,
    [CallerLineNumber] int line = 0,
    [CallerMemberName] string? function = null
)
```

## Logging

```csharp
Daemon.Log("user signed in");           // severity: info
Daemon.Warn("disk usage at 89%");       // severity: warn
Daemon.Error("failed to connect");      // severity: error
```

## SQL query tracking

```csharp
var sw = Stopwatch.StartNew();
var users = await db.Users.Where(u => u.Active).ToListAsync();
sw.Stop();
Daemon.Query("SELECT * FROM Users WHERE Active = 1", sw.Elapsed.TotalMilliseconds);
```

With Entity Framework Core interceptor:

```csharp
public class DaemonAIInterceptor : DbCommandInterceptor
{
    public override DbDataReader ReaderExecuted(
        DbCommand command, CommandExecutedEventData eventData, DbDataReader result)
    {
        Daemon.Query(command.CommandText, eventData.Duration.TotalMilliseconds, "efcore");
        return result;
    }
}

// In DbContext configuration
optionsBuilder.AddInterceptors(new DaemonAIInterceptor());
```

Every EF Core query your application executes now flows to the AI agent.

## Exception capture

```csharp
try
{
    await ProcessPayment(order);
}
catch (Exception ex)
{
    Daemon.Exception(ex);
    throw;
}
```

Captures `ex.Message` and `ex.StackTrace`. Works with any `Exception` subclass.

Global handler in ASP.NET:

```csharp
app.UseExceptionHandler(handler =>
{
    handler.Run(async context =>
    {
        var ex = context.Features.Get<IExceptionHandlerFeature>()?.Error;
        if (ex != null) Daemon.Exception(ex, "aspnet");
        context.Response.StatusCode = 500;
    });
});
```

## Custom observations

```csharp
// HTTP exchange
Daemon.Send(
    new { method = "POST", url = "/api/checkout", status = 502, duration_ms = 1200 },
    severity: "error", kind: "http"
);

// Metric
Daemon.Send(new { name = "queue_depth", value = 342 }, kind: "metric");

// State snapshot
Daemon.Send(
    new { label = "game_state", players = 12, round = 3 },
    kind: "state_snapshot"
);

// Custom channel
Daemon.Send(
    new { @event = "deploy", version = "2.4.1", environment = "staging" },
    kind: "custom", channel: "deploys"
);
```

### Severity levels

`trace` | `debug` | `info` | `warn` | `error`

### Observation kinds

`log` | `query` | `http` | `exception` | `metric` | `state_snapshot` | `custom`

## Configuration

### Daemon endpoint

```bash
DAEMONAI_URL=http://10.0.0.5:9077/ingest dotnet run
```

Or in `launchSettings.json`:

```json
{
  "environmentVariables": {
    "DAEMONAI_URL": "http://127.0.0.1:9077/ingest"
  }
}
```

Default: `http://127.0.0.1:9077/ingest`

### Failure behavior

`HttpClient.PostAsync` is fire-and-forget (no `await`). If the daemon is down, the task faults silently. The 2-second `HttpClient.Timeout` prevents connection accumulation.

Null values are excluded from JSON serialization (`JsonIgnoreCondition.WhenWritingNull`), keeping payloads clean.

Zero NuGet dependencies beyond the .NET SDK itself. Uses `System.Net.Http` and `System.Text.Json`.

## Framework integration

### ASP.NET Core

Add the exception handler and EF Core interceptor shown above. For request logging:

```csharp
app.Use(async (context, next) =>
{
    var sw = Stopwatch.StartNew();
    await next();
    Daemon.Send(new
    {
        method = context.Request.Method,
        url = context.Request.Path.Value,
        status = context.Response.StatusCode,
        duration_ms = sw.Elapsed.TotalMilliseconds
    }, kind: "http", app: "aspnet");
});
```

### Console apps / Top-level statements

```csharp
using DaemonAI;

Daemon.Log("script started");
// ... your code ...
Daemon.Log("script finished", app: "etl-job");
```

## How it works

Each call serializes the payload with `System.Text.Json` and fires an async `HttpClient.PostAsync` to the daemon's `/ingest` endpoint. Source location is injected at compile time by the C# compiler -- no runtime cost.

The daemon normalizes the payload into a structured observation. AI agents query observations through MCP tools. The daemon runs locally. Data stays on your machine.

## Debugging

Set `DAEMONAI_DEBUG=1` to log SDK errors to stderr. Useful when observations aren't arriving:

```bash
DAEMONAI_DEBUG=1 dotnet run
```

When enabled, failed HTTP requests print `[daemonai] <error message>` to stderr.
