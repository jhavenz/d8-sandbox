export interface Daemon8Options {
  kind?: "log" | "query" | "http" | "exception" | "metric" | "state_snapshot" | "custom";
  severity?: "trace" | "debug" | "info" | "warn" | "error";
  channel?: string;
  app?: string;
}

declare function daemon8(data: any, opts?: Daemon8Options): void;

declare namespace daemon8 {
  function log(message: string, opts?: Daemon8Options): void;
  function warn(message: string, opts?: Daemon8Options): void;
  function error(message: string, opts?: Daemon8Options): void;
  function query(sql: string, durationMs: number, opts?: Daemon8Options): void;
  function exception(err: Error | string, opts?: Daemon8Options): void;
}

export = daemon8;
