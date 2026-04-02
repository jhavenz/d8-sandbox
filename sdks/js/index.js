const DAEMON8_URL = process.env.DAEMON8_URL || "http://127.0.0.1:9077/ingest";

/**
 * Send an observation to Daemon8.
 *
 * @param {any} data - Any JSON-serializable value
 * @param {object} [opts] - Optional metadata
 * @param {string} [opts.kind] - Observation kind: log, query, http, exception, metric, state_snapshot, custom
 * @param {string} [opts.severity] - trace, debug, info, warn, error
 * @param {string} [opts.channel] - Custom channel name
 * @param {string} [opts.app] - Application name
 */
function daemon8(data, opts = {}) {
  const stack = new Error().stack || "";
  const frame = stack.split("\n")[2] || "";
  const match = frame.match(/\((.+):(\d+):\d+\)/) || frame.match(/at (.+):(\d+):\d+/);

  const body = {
    data: typeof data === "string" ? { message: data } : data,
    severity: opts.severity || "debug",
    app: opts.app || "node",
    ...(opts.kind && { kind: opts.kind }),
    ...(opts.channel && { channel: opts.channel }),
    ...(match && { file: match[1], line: parseInt(match[2], 10) }),
  };

  fetch(DAEMON8_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(2000),
  }).catch((err) => {
    if (process.env.DAEMON8_DEBUG) {
      console.error("[daemon8]", err.message || err);
    }
  });
}

daemon8.log = (msg, opts) => daemon8({ message: msg }, { severity: "info", ...opts });
daemon8.warn = (msg, opts) => daemon8({ message: msg }, { severity: "warn", ...opts });
daemon8.error = (msg, opts) => daemon8({ message: msg }, { severity: "error", ...opts });

daemon8.query = (sql, durationMs, opts) =>
  daemon8({ sql, duration_ms: durationMs }, { kind: "query", ...opts });

daemon8.exception = (err, opts) =>
  daemon8(
    { message: err.message || String(err), trace: err.stack || null },
    { kind: "exception", severity: "error", ...opts }
  );

module.exports = daemon8;
module.exports.default = daemon8;
