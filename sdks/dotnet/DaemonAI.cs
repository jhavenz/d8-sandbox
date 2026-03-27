using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace DaemonAI;

public static class Daemon
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(2) };
    private static readonly string Url = Environment.GetEnvironmentVariable("DAEMONAI_URL")
        ?? "http://127.0.0.1:9077/ingest";
    private static readonly bool Debug = Environment.GetEnvironmentVariable("DAEMONAI_DEBUG") != null;
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public static void Send(
        object data,
        string severity = "debug",
        string? kind = null,
        string? channel = null,
        string? app = null,
        [CallerFilePath] string? file = null,
        [CallerLineNumber] int line = 0,
        [CallerMemberName] string? function = null)
    {
        var payload = new Dictionary<string, object?>
        {
            ["data"] = data is string s ? new { message = s } : data,
            ["severity"] = severity,
            ["app"] = app ?? "dotnet",
            ["file"] = file,
            ["function"] = function,
        };

        if (line > 0) payload["line"] = line;
        if (kind != null) payload["kind"] = kind;
        if (channel != null) payload["channel"] = channel;

        try
        {
            var json = JsonSerializer.Serialize(payload, JsonOpts);
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            Http.PostAsync(Url, content).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            if (Debug) Console.Error.WriteLine($"[daemonai] {ex.Message}");
        }
    }

    public static void Log(
        string message,
        [CallerFilePath] string? file = null,
        [CallerLineNumber] int line = 0,
        [CallerMemberName] string? function = null) =>
        Send(new { message }, "info", file: file, line: line, function: function);

    public static void Warn(
        string message,
        [CallerFilePath] string? file = null,
        [CallerLineNumber] int line = 0,
        [CallerMemberName] string? function = null) =>
        Send(new { message }, "warn", file: file, line: line, function: function);

    public static void Error(
        string message,
        [CallerFilePath] string? file = null,
        [CallerLineNumber] int line = 0,
        [CallerMemberName] string? function = null) =>
        Send(new { message }, "error", file: file, line: line, function: function);

    public static void Query(
        string sql,
        double durationMs,
        string? app = null,
        [CallerFilePath] string? file = null,
        [CallerLineNumber] int line = 0,
        [CallerMemberName] string? function = null) =>
        Send(new { sql, duration_ms = durationMs }, "debug", "query", app: app, file: file, line: line, function: function);

    public static void Exception(
        Exception ex,
        string? app = null,
        [CallerFilePath] string? file = null,
        [CallerLineNumber] int line = 0,
        [CallerMemberName] string? function = null) =>
        Send(new { message = ex.Message, trace = ex.StackTrace }, "error", "exception", app: app, file: file, line: line, function: function);
}
