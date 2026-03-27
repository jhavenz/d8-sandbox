interface DaemonAIOptions {
  kind?: "log" | "query" | "http" | "exception" | "metric" | "state_snapshot" | "custom";
  severity?: "trace" | "debug" | "info" | "warn" | "error";
  channel?: string;
  app?: string;
}

declare function daemonai(data: any, opts?: DaemonAIOptions): void;

declare namespace daemonai {
  function log(message: string, opts?: DaemonAIOptions): void;
  function warn(message: string, opts?: DaemonAIOptions): void;
  function error(message: string, opts?: DaemonAIOptions): void;
  function query(sql: string, durationMs: number, opts?: DaemonAIOptions): void;
  function exception(err: Error | string, opts?: DaemonAIOptions): void;
}

export = daemonai;
export default daemonai;
