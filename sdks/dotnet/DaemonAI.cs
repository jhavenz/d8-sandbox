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

    public static void Send(
        object data,
        string severity = "debug",
        string? kind = null,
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
            ["line"] = line,
            ["function"] = function,
        };

        if (kind != null) payload["kind"] = kind;

        try
        {
            var json = JsonSerializer.Serialize(payload);
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            Http.PostAsync(Url, content).ConfigureAwait(false);
        }
        catch { }
    }

    public static void Log(string message) => Send(new { message }, "info");
    public static void Warn(string message) => Send(new { message }, "warn");
    public static void Error(string message) => Send(new { message }, "error");

    public static void Query(string sql, double durationMs, string? app = null) =>
        Send(new { sql, duration_ms = durationMs }, "debug", "query", app);

    public static void Exception(Exception ex, string? app = null) =>
        Send(new { message = ex.Message, trace = ex.StackTrace }, "error", "exception", app);
}
