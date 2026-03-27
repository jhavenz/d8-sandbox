const DAEMONAI_URL = process.env.DAEMONAI_URL || "http://127.0.0.1:9077/ingest";

/**
 * Send an observation to DaemonAI.
 *
 * @param {any} data - Any JSON-serializable value
 * @param {object} [opts] - Optional metadata
 * @param {string} [opts.kind] - Observation kind: log, query, http, exception, metric, state_snapshot, custom
 * @param {string} [opts.severity] - trace, debug, info, warn, error
 * @param {string} [opts.channel] - Custom channel name
 * @param {string} [opts.app] - Application name
 */
function daemonai(data, opts = {}) {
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

  fetch(DAEMONAI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(2000),
  }).catch((err) => {
    if (process.env.DAEMONAI_DEBUG) {
      console.error("[daemonai]", err.message || err);
    }
  });
}

daemonai.log = (msg, opts) => daemonai({ message: msg }, { severity: "info", ...opts });
daemonai.warn = (msg, opts) => daemonai({ message: msg }, { severity: "warn", ...opts });
daemonai.error = (msg, opts) => daemonai({ message: msg }, { severity: "error", ...opts });

daemonai.query = (sql, durationMs, opts) =>
  daemonai({ sql, duration_ms: durationMs }, { kind: "query", ...opts });

daemonai.exception = (err, opts) =>
  daemonai(
    { message: err.message || String(err), trace: err.stack || null },
    { kind: "exception", severity: "error", ...opts }
  );

module.exports = daemonai;
module.exports.default = daemonai;
