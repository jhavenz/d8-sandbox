import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { HighlightedCodeBlock as CodeBlock } from "#/components/HighlightedCodeBlock";

type DocsGroupId = "start-here" | "user-guide" | "reference";

export type DocsGroup = {
  id: DocsGroupId;
  label: string;
};

export type DocsPage = {
  slug: string;
  title: string;
  navLabel: string;
  group: DocsGroupId;
  description: string;
  body: ReactNode;
};

export const DOCS_GROUPS: DocsGroup[] = [
  { id: "start-here", label: "Start Here" },
  { id: "user-guide", label: "User Guide" },
  { id: "reference", label: "Reference" },
];

function Callout({ children }: { children: ReactNode }) {
  return (
    <div className="border-l-2 border-d8-primary bg-d8-surface-1 px-4 py-3 my-5 rounded-r-[4px]">
      <div className="text-[14px] text-d8-text-muted leading-relaxed">
        {children}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-[18px] md:text-[22px] font-sans text-d8-text tracking-[-0.02em] mt-10 mb-3">
      {children}
    </h2>
  );
}

function SimpleTable({
  headers,
  rows,
  colWidths,
}: {
  headers: string[];
  rows: ReactNode[][];
  colWidths?: string[];
}) {
  return (
    <div className="overflow-x-auto my-5">
      <table className="w-full text-[14px]">
        {colWidths && (
          <colgroup>
            {colWidths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
        )}
        <thead>
          <tr className="border-b border-d8-border bg-d8-surface-1">
            {headers.map((header) => (
              <th
                key={header}
                className="text-left py-2.5 pl-3 pr-4 text-[11px] uppercase tracking-[0.1em] text-d8-text"
                style={{ fontWeight: 600 }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="border-b border-d8-border/50 align-top"
            >
              {row.map((cell, index) => (
                <td
                  key={index}
                  className={`py-3 pl-3 ${index < row.length - 1 ? "pr-6" : ""} ${index === 0 ? "text-d8-text" : "text-d8-text-muted"} leading-relaxed`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const DOCS_PAGES: DocsPage[] = [
  {
    slug: "why-daemon8-exists",
    title: "Why Daemon8 Exists",
    navLabel: "Why Daemon8 Exists",
    group: "start-here",
    description:
      "The old logging model assumed humans would always do the stitching.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Most developers don't need this problem explained to them. They've
          lived it. One service writes to stdout. Another writes to some obscure
          file(s) on the filesystem. The browser has its own console. Mobile
          emulators write somewhere else. Logging timestamps continue with
          ad-hoc formatting. The pain is real because the sprawl is real.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          For a long time, this has been normal. Humans have been expected to
          know where the useful output lived, go get it, and carry it from place
          to place. That was the deal. The machine produced output. The human
          did the stitching.
        </p>

        <SectionTitle>The Old Deal</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Conventional logging made sense when humans were the only consumers
          and the cost of scattered output has mostly been accepted as part of
          the job. That assumption is what no longer holds. Modern development
          creates robust output across apps, browsers, devices, terminals, and
          conversations. Up until now, it's still isolated.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          The result is not just messy. It is expensive. Time disappears into
          hunting, filtering, relaying, and re-explaining facts your system
          already knows.
        </p>

        <SectionTitle>What Agents Expose</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Agentic development has exposed this waste as impossible to ignore. An
          agent can read a codebase in seconds, but it still has no insight into
          the broader context that's constantly flowing through your system.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          That is the real break. Once agents enter the workflow, the old model
          stops looking merely inconvenient and the entire foundation needs to
          be revisited from 1st principles.
        </p>

        <SimpleTable
          headers={["What Usually Happens", "What It Costs You"]}
          rows={[
            [
              "Runtime evidence is scattered across tools and files",
              "You spend time locating truth before you can use it",
            ],
            [
              "Agents only know what you manually relay",
              "Their help starts late and loses fidelity",
            ],
            [
              "Findings live inside one session at a time",
              "The next person or agent starts over",
            ],
          ]}
        />

        <Callout>Daemon8 exists to remove the relay tax.</Callout>
      </>
    ),
  },
  {
    slug: "from-logs-to-a-shared-stream",
    title: "From Logs To A Shared Stream",
    navLabel: "From Logs To A Shared Stream",
    group: "start-here",
    description:
      "Start with logs. Then widen the frame to everything else developers actually use to reason about a system.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The shared-stream model treats all runtime output as one class of
          useful evidence: browser console, network traffic, application events,
          device logcat, and agent findings all land in the same local, durable,
          queryable store. Any number of agents, or the developer, read from
          that store directly — no relay required.
        </p>

        <SectionTitle>The Shift</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Once those things are treated as one class of useful system evidence,
          the primitive changes. You don't want five better viewers and three
          better consoles. You want one place where useful observations can be
          extracted, whether by human or agent.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          This is also why agentic output belongs here. Plans, partial answers,
          agent findings — these are part of the operational context. So long as
          they're siloed across isolated sessions, the whole workflow keeps
          paying the relay tax: copying, restating, and re-explaining context
          that already exists somewhere in the system.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Free gives you the query layer. Pro adds the command layer. First the
          stream becomes visible. Then it becomes interactive.
        </p>

        <SimpleTable
          headers={["Old Model", "Shared-Stream Model"]}
          rows={[
            [
              "Logs live in separate tools",
              "Observations from many sources land in one stream",
            ],
            [
              "Conversations sit outside runtime evidence",
              "Findings can live alongside runtime facts",
            ],
            [
              "Humans move context by hand",
              "Humans and agents query the same trail",
            ],
          ]}
        />

        <SectionTitle>What The Stream Changes</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          A shared stream turns scattered output into durable context. What
          happened can still be there later. One agent can leave something
          behind for another. The human stops being the only thing holding the
          trail together.
        </p>

        <SectionTitle>What's Feeding The Stream</SectionTitle>
        <SimpleTable
          headers={["Source", "How It Connects"]}
          rows={[
            [
              "Browser (Chrome CDP)",
              "The daemon connects to Chrome in the background when it starts. Console output and network requests flow into the stream automatically. No configuration required.",
            ],
            [
              "Android (ADB)",
              "When an ADB-connected device or emulator is detected at startup, the daemon begins capturing logcat output automatically. If no device is connected, ADB is silently ignored.",
            ],
            [
              "Application ingest",
              "Any application, service, or agent writes directly into the stream via HTTP POST to localhost:9077/ingest. Language-agnostic. No SDK required.",
            ],
          ]}
        />

        <SectionTitle>How The Browser Source Works</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Daemon8 connects to Chrome via the Chrome DevTools Protocol (CDP),
          implemented from the ground up — not wrapped around a third-party
          library. Once connected, the daemon captures console output at all
          severity levels and all network requests and responses, writing each
          as an observation into the stream. The daemon discovers Chrome at{" "}
          <code className="font-mono text-d8-text text-[13px]">
            localhost:9222
          </code>{" "}
          and reconnects automatically if Chrome restarts.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          The Free tier receives from the browser — it does not issue commands
          to it. For practical steps on verifying the connection and using
          checkpoints with browser data, see{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "monitor-browser-activity" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Monitor Browser Activity
          </Link>
          .
        </p>

        <Callout>
          Chrome accumulates memory over long sessions and can become unstable —
          this is a known Chrome behavior, not a daemon defect. The daemon
          reconnects automatically when Chrome restarts.
        </Callout>

        <SectionTitle>How ADB Works</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          When Daemon8 starts and detects an ADB-connected device or emulator,
          it begins capturing logcat output automatically. If no device is
          connected, ADB is silently ignored — no error, no configuration
          required. When using an Android emulator, run{" "}
          <code className="font-mono text-d8-text text-[13px]">
            adb reverse tcp:9077 tcp:9077
          </code>{" "}
          to forward the ingest port so that HTTP observations from inside the
          emulator reach the daemon on the host machine.
        </p>

        <SectionTitle>How Checkpoints Work</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          A checkpoint marks the current position in the stream. Pass the
          checkpoint ID to{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_observe
          </code>{" "}
          via{" "}
          <code className="font-mono text-d8-text text-[13px]">
            since_checkpoint
          </code>{" "}
          to receive only observations that arrived after that point.
          Checkpoints work across all sources — browser output, ADB logcat, and
          HTTP ingest are all in the same stream and filtered the same way.
          Agents use checkpoints before triggering a change, then observe only
          the resulting delta.
        </p>

        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Coming next: language SDKs and ingest libraries for every major
          language, plus lightweight framework wrappers so that SQL queries,
          exceptions, and application logs flow directly into Daemon8 as they
          happen — no manual relay, no copy-paste.
        </p>
      </>
    ),
  },
  {
    slug: "free-vs-pro",
    title: "Free Vs Paid",
    navLabel: "Free Vs Paid",
    group: "start-here",
    description: "Free is the query layer. Paid is the command layer.",
    body: (
      <>
        <p className="text-[18px] text-d8-text" style={{ fontWeight: 500 }}>
          Free or $100/year. Unlimited devices.
        </p>
        <p className="text-[16px] text-d8-text leading-relaxed mt-3">
          Free lets you observe and query the stream. Paid lets you act through
          it.
        </p>

        <SectionTitle>What Free Gives You</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Free is the full query layer. It is enough to make the shared-stream
          model real. You can install the daemon, connect your tool, inspect
          what the daemon can see, write observations into the stream, and reuse
          that context across sessions.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>
            the six core MCP tools:{" "}
            <code className="font-mono text-d8-text text-[13px]">
              debug_summary
            </code>
            ,{" "}
            <code className="font-mono text-d8-text text-[13px]">
              debug_observe
            </code>
            ,{" "}
            <code className="font-mono text-d8-text text-[13px]">
              debug_checkpoint
            </code>
            ,{" "}
            <code className="font-mono text-d8-text text-[13px]">
              debug_ingest
            </code>
            ,{" "}
            <code className="font-mono text-d8-text text-[13px]">
              debug_subscribe
            </code>
            , and{" "}
            <code className="font-mono text-d8-text text-[13px]">
              debug_connections
            </code>
          </li>
          <li>shared context across sessions, agents, and local workflows</li>
          <li>the ability to prove the model before you pay</li>
        </ul>

        <SectionTitle>What Paid Adds</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Paid adds the command layer. That is where an agent stops at seeing
          what happened and starts acting through connected systems in response.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>
            two Pro MCP tools:{" "}
            <code className="font-mono text-d8-text text-[13px]">
              debug_act
            </code>{" "}
            and{" "}
            <code className="font-mono text-d8-text text-[13px]">
              debug_connect
            </code>
          </li>
          <li>
            browser actions and inspection: screenshots, DOM reads, JS
            evaluation, storage, navigation, and viewport control
          </li>
          <li>an interactive stream, not only an observable one</li>
        </ul>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          For the full list of browser actions and their parameters, see the{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "debug-act" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            debug_act reference
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    slug: "quickstart",
    title: "Quickstart",
    navLabel: "Quickstart",
    group: "start-here",
    description: "Get Daemon8 up and running quickly.",
    body: (
      <>
        <SectionTitle>1. Install Daemon8</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Copy the install command from your dashboard. It is tied to your
          account-backed setup flow.
        </p>
        <CodeBlock
          code={`curl -fsSL https://daemon8.ai/install/YOUR_KEY | sh`}
          lang="bash"
        />

        <SectionTitle>2. Connect Your AI Tool</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Run setup so your tool knows how to talk to the daemon. Setup detects
          Claude Code, Cursor, and Windsurf automatically — see{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "connect-your-ai-tool" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Connect Your AI Tool
          </Link>{" "}
          for the full list and what gets configured.
        </p>
        <CodeBlock code={`daemon8 setup`} lang="bash" />

        <SectionTitle>3. Send One Observation</SectionTitle>
        <CodeBlock
          code={`curl -X POST http://localhost:9077/ingest \\
  -H "Content-Type: application/json" \\
  -d '{
    "kind": "log",
    "app": "quickstart",
    "severity": "info",
    "data": {
      "message": "daemon8 quickstart reached the stream"
    }
  }'`}
          lang="bash"
        />

        <SectionTitle>4. Ask Your Agent To Read It</SectionTitle>
        <CodeBlock
          code={`Use debug_summary first, then call debug_observe and tell me whether you can see the quickstart observation.`}
          lang="text"
        />

        <SectionTitle>What Just Happened</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          You wrote one piece of output into the local daemon. The daemon stored
          it as a durable observation. Your tool then queried that observation
          through MCP. That is the core loop: something writes, something reads,
          and the context no longer depends on copy-paste.
        </p>

        <Callout>
          If this worked, continue to{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "connect-your-ai-tool" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Connect Your AI Tool
          </Link>{" "}
          or{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "send-application-telemetry" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Send Application Telemetry
          </Link>
          . If it did not, go straight to{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "troubleshooting" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Troubleshooting
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: "user-guide",
    title: "User Guide",
    navLabel: "User Guide",
    group: "user-guide",
    description: "Use these pages when you want to put the model to work.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          These pages focus on practical work: connect a tool, write useful
          output, share context, and recover quickly when the loop breaks.
        </p>

        <SimpleTable
          headers={["Task", "Page"]}
          rows={[
            ["Connect Daemon8 to your coding tool", "Connect Your AI Tool"],
            [
              "Monitor browser activity and connected devices",
              "Monitor Browser Activity",
            ],
            [
              "Write output from your app into the stream",
              "Send Application Telemetry",
            ],
            [
              "Share context between more than one agent",
              "Multi-Agent Coordination",
            ],
            ["Understand what telemetry is collected", "Telemetry And Privacy"],
            ["Recover from a broken first-run setup", "Troubleshooting"],
          ]}
        />
      </>
    ),
  },
  {
    slug: "connect-your-ai-tool",
    title: "Connect Your AI Tool",
    navLabel: "Connect Your AI Tool",
    group: "user-guide",
    description:
      "Run setup so your coding tool can discover Daemon8 through MCP.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Once Daemon8 is installed, the next job is simple: let your coding
          tool see it. In practice that means writing the MCP configuration your
          tool already expects.
        </p>

        <SectionTitle>The Command</SectionTitle>
        <CodeBlock code={`daemon8 setup`} lang="bash" />

        <SectionTitle>What MCP Means Here</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          MCP is the bridge between your coding tool and Daemon8. You don't need
          the protocol details here. The important part is that setup gives your
          tool the configuration it needs so the daemon appears as a usable tool
          surface.
        </p>

        <SectionTitle>Supported Tools</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Setup detects which tools are installed and writes the MCP
          configuration to the location each tool already expects.
        </p>
        <SimpleTable
          headers={["Tool", "Config File Written"]}
          rows={[
            [
              "Claude Code",
              <code className="font-mono text-d8-text text-[13px]">
                ~/.claude.json
              </code>,
            ],
            [
              "Cursor",
              <code className="font-mono text-d8-text text-[13px]">
                ~/.cursor/mcp.json
              </code>,
            ],
            [
              "Windsurf",
              <code className="font-mono text-d8-text text-[13px]">
                ~/.codeium/windsurf/mcp_config.json
              </code>,
            ],
          ]}
        />
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          For Claude Code, setup also registers the{" "}
          <code className="font-mono text-d8-text text-[13px]">
            daemon8 channel
          </code>{" "}
          stdio process so that high-severity observations are pushed directly
          into your session as they arrive.
        </p>

        <SectionTitle>What Setup Does</SectionTitle>
        <SimpleTable
          headers={["Step", "Result"]}
          rows={[
            [
              "Detect installed tools",
              "Checks for each supported tool by looking for its config directory",
            ],
            [
              "Write the MCP config entry",
              "Registers the daemon HTTP MCP server at http://localhost:{port}/mcp",
            ],
            [
              "Skip already-configured tools",
              "Does not overwrite an existing Daemon8 entry — run setup again to update",
            ],
          ]}
        />

        <SectionTitle>What To Check Next</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          After setup, ask your tool to call{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_summary
          </code>{" "}
          first, then{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_observe
          </code>
          . That tells you whether the tool can see the daemon and whether the
          stream is readable.
        </p>
        <CodeBlock
          code={`Use debug_summary first, then call debug_observe and tell me what the daemon can currently see.`}
          lang="text"
        />

        <Callout>
          If setup works, the next useful step is{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "send-application-telemetry" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Send Application Telemetry
          </Link>
          . If it doesn't, use{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "troubleshooting" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Troubleshooting
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: "monitor-browser-activity",
    title: "Monitor Browser Activity",
    navLabel: "Monitor Browser Activity",
    group: "user-guide",
    description:
      "How Daemon8 connects to Chrome, what it captures, and how to verify the connection.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Daemon8 connects to Chrome in the background when it starts — no setup
          is required for the browser connection. Once connected, console output
          and network traffic flow into the stream automatically.
        </p>

        <SectionTitle>What The Browser Source Captures</SectionTitle>
        <SimpleTable
          headers={["Observation Type", "Kind Tag", "What It Carries"]}
          rows={[
            [
              "Console output",
              <code className="font-mono text-d8-text text-[13px]">log</code>,
              "All console.log, console.warn, console.error calls at their corresponding severity levels",
            ],
            [
              "Network requests",
              <code className="font-mono text-d8-text text-[13px]">
                http_exchange
              </code>,
              "Method, URL, status code, and duration for every request and response",
            ],
            [
              "JavaScript exceptions",
              <code className="font-mono text-d8-text text-[13px]">
                js_exception
              </code>,
              "Unhandled exceptions with message, line number, and column",
            ],
            [
              "Page lifecycle",
              <code className="font-mono text-d8-text text-[13px]">
                lifecycle
              </code>,
              "Navigation events and frame lifecycle changes",
            ],
          ]}
        />
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          All browser observations arrive in the stream under{" "}
          <code className="font-mono text-d8-text text-[13px]">
            origin: "browser"
          </code>
          . Filter on this origin in{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_observe
          </code>{" "}
          to isolate browser output from application and device observations.
        </p>

        <SectionTitle>Verifying The Connection</SectionTitle>
        <CodeBlock
          code={`Use debug_connections to list what browser tabs the daemon currently sees.`}
          lang="text"
        />
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          <code className="font-mono text-d8-text text-[13px]">
            debug_connections
          </code>{" "}
          returns each connected tab with its URL and tab ID.{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_summary
          </code>{" "}
          shows whether a browser source is active and how many observations it
          has contributed to the stream. If both show no browser, Chrome is
          either not running or remote debugging is not enabled.
        </p>

        <SectionTitle>How The CDP Connection Works</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The daemon implements the Chrome DevTools Protocol from the ground up
          — not wrapped around a third-party library. It discovers Chrome at{" "}
          <code className="font-mono text-d8-text text-[13px]">
            localhost:9222
          </code>{" "}
          and connects to each open tab, maintaining a persistent listener for
          console events, network events, and exceptions. The connection
          persists across page navigations within a tab.
        </p>

        <Callout>
          Chrome must be running with remote debugging enabled. Start it with{" "}
          <code className="font-mono text-d8-text text-[12px]">
            --remote-debugging-port=9222
          </code>
          . If{" "}
          <code className="font-mono text-d8-text text-[12px]">
            debug_connections
          </code>{" "}
          shows no browser after starting the daemon, this flag is the first
          thing to check.
        </Callout>

        <SectionTitle>Chrome Stability</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Chrome accumulates memory and degrades over time in long-running
          sessions — this is widely documented behavior in the developer
          community and not specific to Daemon8. The daemon handles reconnection
          automatically when Chrome restarts. If browser observations stop
          appearing, call{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_connections
          </code>{" "}
          to confirm the connection state before investigating further.
        </p>

        <SectionTitle>Connected Devices (ADB)</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          When Daemon8 starts and detects an ADB-connected device or emulator,
          it begins capturing logcat output automatically. If no device is
          connected, the daemon silently skips ADB — no error, no configuration
          required. Device observations appear in the stream under{" "}
          <code className="font-mono text-d8-text text-[13px]">
            origin: "device"
          </code>
          .
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          When using an Android emulator, run{" "}
          <code className="font-mono text-d8-text text-[13px]">
            adb reverse tcp:9077 tcp:9077
          </code>{" "}
          so that HTTP ingest calls from inside the emulator reach the daemon on
          the host machine. This port forwarding is required any time your app
          code posts observations to{" "}
          <code className="font-mono text-d8-text text-[13px]">
            localhost:9077/ingest
          </code>{" "}
          from within the emulator.
        </p>

        <SectionTitle>Using Checkpoints With Browser Data</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Call{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_checkpoint
          </code>{" "}
          before opening a page or triggering a user flow. Then call{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_observe
          </code>{" "}
          with{" "}
          <code className="font-mono text-d8-text text-[13px]">
            since_checkpoint
          </code>{" "}
          to see only the observations that arrived during that flow — console
          output, network requests, and exceptions, all in one query.
        </p>
        <CodeBlock
          code={`1. debug_checkpoint                         — mark the before-state
2. [trigger the flow in the browser]
3. debug_observe with since_checkpoint      — see only what happened during the flow`}
          lang="text"
        />

        <Callout>
          For browser commands and device control, see{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "debug-act" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            debug_act (Pro)
          </Link>
          . Commands require a Pro license; the Free tier receives from the
          browser but cannot issue actions to it.
        </Callout>
      </>
    ),
  },
  {
    slug: "send-application-telemetry",
    title: "Send Application Telemetry",
    navLabel: "Send Application Telemetry",
    group: "user-guide",
    description: "Write one event into the stream over HTTP and query it back.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Start small. You don't need an SDK migration or a large rollout to
          prove the model. One useful write is enough.
        </p>

        <SectionTitle>Write One Observation</SectionTitle>
        <CodeBlock
          code={`curl -X POST http://localhost:9077/ingest \\
  -H "Content-Type: application/json" \\
  -d '{
    "kind": "log",
    "app": "checkout",
    "severity": "info",
    "data": {
      "message": "payment attempt started"
    }
  }'`}
          lang="bash"
        />

        <SectionTitle>What Matters In The Payload</SectionTitle>
        <SimpleTable
          headers={["Field", "Why It Helps"]}
          rows={[
            ["kind", "Tells Daemon8 what sort of observation this is"],
            ["app", "Gives you a stable source name to filter on later"],
            [
              "severity",
              "Helps both humans and agents prioritize what they are looking at",
            ],
            ["data", "Carries the actual message or structured detail"],
          ]}
        />

        <SectionTitle>Query It Back</SectionTitle>
        <CodeBlock
          code={`Use debug_observe and tell me whether you can see the "payment attempt started" observation from app "checkout".`}
          lang="text"
        />

        <SectionTitle>Why This Matters</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The moment your app writes into the stream, that output stops being
          trapped in one local surface. It becomes durable context your tool can
          query later.
        </p>

        <SectionTitle>Language Examples</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The ingest endpoint is a plain HTTP POST. No SDK required.
        </p>

        <p
          className="text-[13px] text-d8-text-muted uppercase tracking-[0.08em] mt-6 mb-2"
          style={{ fontWeight: 500 }}
        >
          Node.js
        </p>
        <CodeBlock
          code={`await fetch('http://localhost:9077/ingest', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    kind: 'log',
    app: 'checkout',
    severity: 'info',
    data: { message: 'payment attempt started' },
  }),
})`}
          lang="javascript"
        />

        <p
          className="text-[13px] text-d8-text-muted uppercase tracking-[0.08em] mt-6 mb-2"
          style={{ fontWeight: 500 }}
        >
          PHP
        </p>
        <CodeBlock
          code={`$payload = json_encode([
    'kind'     => 'log',
    'app'      => 'checkout',
    'severity' => 'info',
    'data'     => ['message' => 'payment attempt started'],
]);

$ch = curl_init('http://localhost:9077/ingest');
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_exec($ch);`}
          lang="php"
        />

        <p
          className="text-[13px] text-d8-text-muted uppercase tracking-[0.08em] mt-6 mb-2"
          style={{ fontWeight: 500 }}
        >
          Python
        </p>
        <CodeBlock
          code={`import requests

requests.post('http://localhost:9077/ingest', json={
    'kind': 'log',
    'app': 'checkout',
    'severity': 'info',
    'data': {'message': 'payment attempt started'},
})`}
          lang="python"
        />

        <p
          className="text-[13px] text-d8-text-muted uppercase tracking-[0.08em] mt-6 mb-2"
          style={{ fontWeight: 500 }}
        >
          Rust
        </p>
        <CodeBlock
          code={`use serde_json::json;

let client = reqwest::Client::new();
client
    .post("http://localhost:9077/ingest")
    .json(&json!({
        "kind": "log",
        "app": "checkout",
        "severity": "info",
        "data": { "message": "payment attempt started" }
    }))
    .send()
    .await?;`}
          lang="rust"
        />

        <p
          className="text-[13px] text-d8-text-muted uppercase tracking-[0.08em] mt-6 mb-2"
          style={{ fontWeight: 500 }}
        >
          .NET
        </p>
        <CodeBlock
          code={`using var client = new HttpClient();
var payload = JsonSerializer.Serialize(new {
    kind = "log",
    app = "checkout",
    severity = "info",
    data = new { message = "payment attempt started" }
});
await client.PostAsync(
    "http://localhost:9077/ingest",
    new StringContent(payload, Encoding.UTF8, "application/json")
);`}
          lang="csharp"
        />

        <Callout>
          For the full field reference including optional fields and all valid{" "}
          <code className="font-mono text-d8-text text-[12px]">kind</code>{" "}
          values, see{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "http-ingest" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            HTTP Ingest
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: "multi-agent-coordination",
    title: "Multi-Agent Coordination",
    navLabel: "Multi-Agent Coordination",
    group: "user-guide",
    description:
      "Use the stream as shared context so one agent can leave work behind for another.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Daemon8 gives multiple agents a durable place to review the same
          stream. One session can find something useful. Another can pick it up
          later without starting from zero.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          This work is still early, but there's been good progress already. For
          the next layer of this work —{" "}
          <a
            href="https://github.com/havy-tech/daemon8-community?tab=readme-ov-file"
            target="_blank"
            rel="noopener noreferrer"
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Warp launch configurations, coordination examples, and more
            advanced multi-agent patterns
          </a>
          {" "}— see the daemon8-community repository.
        </p>

        <SectionTitle>A Small Coordination Loop</SectionTitle>
        <CodeBlock
          code={`Use debug_ingest to write a note into the stream:

{
  "app": "agent-a",
  "data": {
    "message": "Found the checkout timeout in the payment callback"
  }
}`}
          lang="text"
        />
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Then have another agent call{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_observe
          </code>{" "}
          with that source name or message fragment.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          That is the simple version. One agent leaves context behind. Another
          agent reads it directly. The human stops being the only relay between
          them.
        </p>

        <SectionTitle>What Changed</SectionTitle>
        <SimpleTable
          headers={["Without A Shared Stream", "With Daemon8"]}
          rows={[
            [
              "A finding lives inside one isolated session",
              "A finding becomes queryable context",
            ],
            [
              "Humans relay the same handoff repeatedly",
              "The next agent can query the stream directly",
            ],
            [
              "Useful context disappears with the conversation",
              "Useful context can stay durable and visible",
            ],
          ]}
        />

        <SectionTitle>Keep The Goal Simple</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The point is not to make multi-agent work sound exotic. The point is
          to remove relay work. If the system keeps the context available, the
          human can spend more time on judgment and less time on repetition.
        </p>
      </>
    ),
  },
  {
    slug: "telemetry-and-privacy",
    title: "Telemetry And Privacy",
    navLabel: "Telemetry And Privacy",
    group: "user-guide",
    description:
      "A direct explanation of what Daemon8 collects, what is optional, and what is not.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          A direct explanation of what Daemon8 collects to help improve the application.
        </p>

        <SectionTitle>Baseline Telemetry</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          These are anonymous analytics received on an 8-hour interval.
        </p>
        <SimpleTable
          headers={["Baseline Field", "Purpose"]}
          rows={[
            ["OS", "Basic product and support context"],
            ["Environment", "Understand where Daemon8 is running"],
            ["Daemon version", "Track product health across versions"],
            ["Machine ID", "Tie verify activity to a stable install identity"],
          ]}
        />

        <SectionTitle>Extended Telemetry</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Opt-in only. Provides us with some additional helpful information:
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>that extended telemetry was enabled on that install</li>
          <li>daemon uptime in hours</li>
          <li>tool-call usage buckets</li>
        </ul>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Opt in or out during{" "}
          <code className="font-mono text-d8-text text-[13px]">
            daemon8 setup
          </code>
          . Change the preference later with{" "}
          <code className="font-mono text-d8-text text-[13px]">
            daemon8 config set telemetry.extended true|false
          </code>{" "}
          or by running{" "}
          <code className="font-mono text-d8-text text-[13px]">
            daemon8 setup
          </code>{" "}
          again.
        </p>

      </>
    ),
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting",
    navLabel: "Troubleshooting",
    group: "user-guide",
    description:
      "Check the loop first: daemon running, tool connected, observation written, observation readable.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Most first-run problems come from one break in the loop: the daemon is
          not running, the tool never connected to it, or the observation never
          made it into the stream.
        </p>

        <SectionTitle>Start With The Smallest Check</SectionTitle>
        <CodeBlock
          code={`Ask your tool to call debug_summary first. If that fails, your tool is not seeing the daemon yet.`}
          lang="text"
        />

        <SectionTitle>Common Problems</SectionTitle>
        <SimpleTable
          headers={["Problem", "Check This First"]}
          rows={[
            [
              "Your tool can't see any daemon tools",
              "Run daemon8 setup again, then restart or reload the tool that reads MCP config",
            ],
            [
              "An observation never appears",
              <>
                Confirm you sent it to{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  http://localhost:9077/ingest
                </code>{" "}
                and then query with{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  debug_observe
                </code>
              </>,
            ],
            [
              "The install flow feels wrong or incomplete",
              "Copy the install command from your dashboard again so you're using the account-backed token",
            ],
            [
              "You are not sure the daemon is alive",
              <>
                Call{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  debug_summary
                </code>{" "}
                before trying anything more specific
              </>,
            ],
            [
              "Browser observations not appearing",
              <>
                Call{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  debug_connections
                </code>{" "}
                to check the browser connection state. If no browser is listed,
                Chrome may not be running with remote debugging enabled (
                <code className="font-mono text-d8-text text-[12px]">
                  --remote-debugging-port=9222
                </code>
                )
              </>,
            ],
            [
              "Browser connection drops or goes silent",
              "Chrome accumulates memory over long sessions and can become unstable. Restart Chrome — the daemon reconnects automatically.",
            ],
            [
              "ADB device not showing in debug_connections",
              <>
                Confirm ADB sees the device (
                <code className="font-mono text-d8-text text-[12px]">
                  adb devices
                </code>
                ). Restart the daemon after connecting the device — ADB is
                detected at startup
              </>,
            ],
            [
              "Emulator ingest not arriving",
              <>
                Run{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  adb reverse tcp:9077 tcp:9077
                </code>{" "}
                inside the emulator to forward the ingest port to the host
                machine
              </>,
            ],
          ]}
        />

        <Callout>
          Use{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "connect-your-ai-tool" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Connect Your AI Tool
          </Link>{" "}
          if the MCP surface is missing, or{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "send-application-telemetry" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            Send Application Telemetry
          </Link>{" "}
          if the write path into the stream is the issue.
        </Callout>
      </>
    ),
  },
  {
    slug: "reference",
    title: "CLI Reference",
    navLabel: "CLI",
    group: "reference",
    description:
      "Every daemon8 command, what it does, and when to reach for it.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The{" "}
          <code className="font-mono text-d8-text text-[13px]">daemon8</code>{" "}
          binary is the full local control surface — installation, service
          management, observation queries, browser control, and configuration.
          Most ongoing agent work happens through the MCP connection, not the
          CLI.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          One important note on tier: the clearest product boundary today lives
          at the MCP layer. Free is the query surface. Pro is the command
          surface. Some{" "}
          <code className="font-mono text-d8-text text-[13px]">
            daemon8 browser
          </code>{" "}
          subcommands reach into the same local action surface as{" "}
          <code className="font-mono text-d8-text text-[13px]">debug_act</code>,
          so read them as part of that same Pro-style command model.
        </p>

        <SectionTitle>Service</SectionTitle>
        <SimpleTable
          headers={["Command", "What It Does"]}
          colWidths={["240px", "auto"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 install
              </code>,
              "Register Daemon8 as a background service. Starts on login, restarts on crash. Run once after first install.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 uninstall
              </code>,
              "Remove the background service. The binary stays on disk. Safe to run twice.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 status
              </code>,
              "Show whether the daemon is running and print connection info. Supports --json and --port.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 logs [-f]
              </code>,
              "Print daemon log output. Pass -f to follow in real time (Ctrl+C to exit).",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 serve
              </code>,
              "Start the daemon in the foreground instead of as a service. All output goes to stderr. Use for debugging.",
            ],
          ]}
        />

        <SectionTitle>Setup</SectionTitle>
        <SimpleTable
          headers={["Command", "What It Does"]}
          colWidths={["240px", "auto"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 setup
              </code>,
              "Run the interactive setup wizard. Handles license key activation, telemetry opt-in, browser path, and MCP config registration. Run again at any time to change preferences.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 license status
              </code>,
              "Show current license status, tier, and expiry.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 license activate
              </code>,
              "Activate a license key on this machine interactively.",
            ],
          ]}
        />

        <SectionTitle>Observation (Free)</SectionTitle>
        <SimpleTable
          headers={["Command", "What It Does"]}
          colWidths={["240px", "auto"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 tail
              </code>,
              "Stream observations in real time as they arrive. Supports --kind, --severity, --origin, --text, --json.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 query
              </code>,
              "Query stored observations from the local stream. Supports --kind, --severity, --origin, --text, --since, --limit, --json.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 connections
              </code>,
              "List active sources currently feeding the stream (browser, ADB, apps). Supports --json and --port.",
            ],
          ]}
        />

        <SectionTitle>Browser Control (Pro)</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          These commands require a Pro license. They access the same browser
          command surface as{" "}
          <code className="font-mono text-d8-text text-[13px]">debug_act</code>.
        </p>
        <SimpleTable
          headers={["Command", "What It Does"]}
          colWidths={["240px", "auto"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 browser tabs
              </code>,
              "List all monitored browser tabs with their IDs and URLs.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 browser eval
              </code>,
              "Evaluate a JavaScript expression in a browser tab and print the result.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 browser screenshot
              </code>,
              "Capture a PNG from a browser tab. Optionally scoped to a CSS selector.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 browser dom
              </code>,
              "Print the rendered DOM HTML for the full page or a specific selector.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 browser inject-css
              </code>,
              "Inject a CSS string into a browser tab.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 browser revert-css
              </code>,
              "Remove all previously injected CSS from a tab.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 browser perf
              </code>,
              "Read performance counters from a browser tab.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 browser set-viewport
              </code>,
              "Set viewport dimensions and enable mobile emulation.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 browser clear-viewport
              </code>,
              "Restore the browser tab to desktop viewport defaults.",
            ],
          ]}
        />

        <SectionTitle>Configuration</SectionTitle>
        <SimpleTable
          headers={["Command", "What It Does"]}
          colWidths={["240px", "auto"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 config show
              </code>,
              "Print the fully resolved configuration, including defaults.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 config path
              </code>,
              "Print the path to the config file Daemon8 is reading from.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 config set &lt;key&gt; &lt;val&gt;
              </code>,
              "Set a config value by dotted key path (e.g. browser.path, server.port). Some keys hot-reload without restarting.",
            ],
          ]}
        />

        <SectionTitle>Diagnostics</SectionTitle>
        <SimpleTable
          headers={["Command", "What It Does"]}
          colWidths={["240px", "auto"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 doctor [--fix]
              </code>,
              "Diagnose common configuration and environment issues. Pass --fix to attempt automatic repairs.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 channel
              </code>,
              "Run the real-time alert relay. Used by Claude Code to receive pushed high-severity observations.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                daemon8 completions &lt;shell&gt;
              </code>,
              "Generate shell completions. Supported shells: bash, elvish, fish, powershell, zsh.",
            ],
          ]}
        />

        <Callout>
          The MCP tool surface is covered in{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "mcp-tools" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            the MCP Tools reference
          </Link>
          . The HTTP write path is in{" "}
          <Link
            to="/docs/$slug"
            params={{ slug: "http-ingest" }}
            className="text-d8-primary hover:opacity-80 transition-opacity"
          >
            HTTP Ingest
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: "configuration",
    title: "Configuration",
    navLabel: "Configuration",
    group: "reference",
    description: "Settings Daemon8 stores locally and how to change them.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Daemon8 stores its configuration in a local SQLite database. Most
          settings are set during{" "}
          <code className="font-mono text-d8-text text-[13px]">
            daemon8 setup
          </code>{" "}
          and can be reconfigured by running setup again.
        </p>

        <SectionTitle>Runtime Settings</SectionTitle>
        <SimpleTable
          headers={["Setting", "Default", "Description"]}
          rows={[
            [
              "Port",
              "9077",
              "The localhost port the daemon listens on for HTTP ingest and the MCP endpoint.",
            ],
            [
              "Log retention",
              "72 hours",
              "How long observations are kept in the local stream before being pruned.",
            ],
            [
              "Extended telemetry",
              "Off",
              "Opt-in usage data (tool call counts, active sources). Set during setup.",
            ],
          ]}
        />

        <SectionTitle>Connection Settings</SectionTitle>
        <SimpleTable
          headers={["Setting", "Description"]}
          rows={[
            [
              "Browser attach",
              <>
                The daemon discovers Chrome at{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  localhost:9222
                </code>{" "}
                automatically. Override the endpoint with{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  daemon8 config set browser.endpoint http://localhost:PORT
                </code>{" "}
                or via the Pro tool{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  debug_connect
                </code>
                .
              </>,
            ],
            [
              "Browser path",
              <>
                Path to the Chrome binary. Set during{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  daemon8 setup
                </code>
                . Override with{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  daemon8 config set browser.path /path/to/chrome
                </code>
                .
              </>,
            ],
            [
              "ADB attach",
              "When an ADB-connected device or emulator is detected at startup, the daemon begins capturing logcat output automatically. When using an Android emulator, run adb reverse tcp:9077 tcp:9077 to forward the ingest port to the host machine.",
            ],
          ]}
        />

        <Callout>
          To reconfigure after initial setup, run{" "}
          <code className="font-mono text-d8-text text-[13px]">
            daemon8 setup
          </code>{" "}
          again. The wizard will walk through the configurable preferences
          without affecting your license key or service registration.
        </Callout>
      </>
    ),
  },
  {
    slug: "mcp-tools",
    title: "MCP Tools",
    navLabel: "MCP Tools",
    group: "reference",
    description:
      "Eight tools total. Six are the free query layer. Two are the Pro command layer.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The MCP tool surface is the cleanest expression of the product split.
          Six tools make up the free query layer. Two more tools make up the Pro
          command layer. Tier enforcement happens at daemon startup: Pro tools
          are never registered in Free mode, so they cannot be called or even
          listed.
        </p>

        <SectionTitle>Free Query Tools (6)</SectionTitle>
        <SimpleTable
          headers={["Tool", "What It Does"]}
          colWidths={["200px", "auto"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                debug_summary
              </code>,
              "Health snapshot of the daemon. Returns tier, active connections (browser, ADB, apps), and recent observation counts. Start here when you are unsure what the daemon can currently see.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                debug_observe
              </code>,
              <>
                Query the observation stream. Filter by{" "}
                <code className="font-mono text-d8-text text-[12px]">kind</code>{" "}
                (<code className="font-mono text-d8-text text-[12px]">log</code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  http_exchange
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  js_exception
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  exception
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  query
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  metric
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  lifecycle
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  state_snapshot
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  custom
                </code>
                ), severity, origin (app, browser, device), or text. Pass{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  since_checkpoint
                </code>{" "}
                to receive only observations that arrived after a specific
                checkpoint.
              </>,
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                debug_checkpoint
              </code>,
              "Mark the current position in the stream. Returns a checkpoint ID. Pass it to debug_observe via since_checkpoint to see only what happened after a specific point.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                debug_ingest
              </code>,
              <>
                Write an observation into the stream. Use for agent notes,
                findings, metrics, or messages to other agents. Accepts{" "}
                <code className="font-mono text-d8-text text-[12px]">app</code>,{" "}
                <code className="font-mono text-d8-text text-[12px]">kind</code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  severity
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">data</code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  channel
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">file</code>
                , and{" "}
                <code className="font-mono text-d8-text text-[12px]">line</code>
                . See{" "}
                <Link
                  to="/docs/$slug"
                  params={{ slug: "http-ingest" }}
                  className="text-d8-primary hover:opacity-80 transition-opacity"
                >
                  HTTP Ingest
                </Link>{" "}
                for the full field reference.
              </>,
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                debug_subscribe
              </code>,
              "Register a real-time alert for the current session. Observations matching your filters (kind, severity, origin, text) are pushed directly into the session as they arrive. No polling needed for critical events.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                debug_connections
              </code>,
              "List every active source currently feeding the stream. Shows connected browsers (with tab info), ADB-connected devices and emulators, and application sources that have written observations via HTTP ingest.",
            ],
          ]}
        />

        <SectionTitle>Pro Command Tools (2)</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Pro tools are the command surface. They are fully absent from the Free
          tool router, so below Pro they do not fail with a permission error.
          They are not there.
        </p>
        <SimpleTable
          headers={["Tool", "What It Does"]}
          colWidths={["200px", "auto"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                debug_act
              </code>,
              <>
                Browser and device control. Actions:{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  eval_js
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  screenshot
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  get_dom
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  navigate
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  inject_css
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  revert_css
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  set_viewport
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  clear_viewport
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  get_perf_metrics
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  list_tabs
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  network_conditions
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  storage_inspect
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  storage_set
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  storage_clear
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  element_at_point
                </code>
                . All browser actions target tabs via an optional tab_id. Device
                screenshots are available via ADB device serial.
              </>,
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                debug_connect
              </code>,
              "Override the Chrome DevTools Protocol (CDP) endpoint. Default is http://localhost:9222. The daemon auto-discovers and reconnects on its own — only use this if Chrome is on a non-standard port. Do not call this for reconnection troubleshooting; the daemon handles that automatically.",
            ],
          ]}
        />

        <SectionTitle>Recommended Call Order</SectionTitle>
        <CodeBlock
          code={`1. debug_summary          — confirm the daemon is alive and what it sees
2. debug_checkpoint       — mark a before-state before making changes
3. debug_observe          — read what is in the stream (use since_checkpoint for delta)
4. debug_ingest           — write findings or notes for this session or another agent
5. debug_act              — take action in the browser (Pro only)`}
          lang="text"
        />
      </>
    ),
  },
  {
    slug: "http-ingest",
    title: "HTTP Ingest",
    navLabel: "HTTP Ingest",
    group: "reference",
    description:
      "The local HTTP write path for sending structured observations into Daemon8.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Use HTTP ingest when your app, service, or script needs to write
          directly into the local stream over localhost.
        </p>

        <SectionTitle>Endpoint</SectionTitle>
        <CodeBlock code={`POST http://localhost:9077/ingest`} lang="http" />

        <SectionTitle>Minimum Useful Payload</SectionTitle>
        <CodeBlock
          code={`{
  "kind": "log",
  "app": "checkout",
  "severity": "info",
  "data": {
    "message": "payment attempt started"
  }
}`}
          lang="json"
        />

        <SectionTitle>Required Fields</SectionTitle>
        <SimpleTable
          headers={["Field", "Type", "When To Use"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">kind</code>,
              "string",
              <>
                Observation category. Valid values:{" "}
                <code className="font-mono text-d8-text text-[12px]">log</code>,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  query
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  http_exchange
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  exception
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  state_snapshot
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  metric
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  custom
                </code>
                . Use{" "}
                <code className="font-mono text-d8-text text-[12px]">log</code>{" "}
                for general application output,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  exception
                </code>{" "}
                for caught errors,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  query
                </code>{" "}
                for database calls. The daemon stores the value as-is; filter on
                it later via{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  debug_observe
                </code>
                .
              </>,
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">app</code>,
              "string",
              "Source name for this observation. Use a stable, lowercase identifier matching your service name (e.g., checkout, worker, api). This becomes the origin filter value in debug_observe.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                severity
              </code>,
              "string",
              <>
                Signal level. Valid values:{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  debug
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">info</code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">warn</code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  error
                </code>
                . Use{" "}
                <code className="font-mono text-d8-text text-[12px]">warn</code>{" "}
                or{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  error
                </code>{" "}
                to trigger push notifications to active agent sessions via{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  debug_subscribe
                </code>
                .
              </>,
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">data</code>,
              "object",
              "Structured payload. Any valid JSON object. The daemon stores the full structure; agents query it with the text filter in debug_observe.",
            ],
          ]}
        />

        <SectionTitle>Optional Fields</SectionTitle>
        <SimpleTable
          headers={["Field", "Type", "When To Use"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                channel
              </code>,
              "string",
              "Logical channel name for grouping observations across sources. Pass to debug_observe to filter by channel.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">file</code>,
              "string",
              "Source file path where the observation originated. Stored for context; not used in filtering.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">line</code>,
              "number",
              "Line number in the source file. Stored for context; not used in filtering.",
            ],
          ]}
        />

        <SectionTitle>What Happens Next</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The daemon accepts the payload and the observation is immediately
          available to{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_observe
          </code>{" "}
          and any active{" "}
          <code className="font-mono text-d8-text text-[13px]">
            debug_subscribe
          </code>{" "}
          filters.
        </p>
      </>
    ),
  },
  {
    slug: "debug-act",
    title: "debug_act (Pro)",
    navLabel: "debug_act (Pro)",
    group: "reference",
    description:
      "All 15 browser and device actions available through the Pro command layer.",
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          <code className="font-mono text-d8-text text-[13px]">debug_act</code>{" "}
          is the Pro command tool. It sends actions through the CDP connection
          to a browser tab, or through ADB to a connected device.
        </p>

        <Callout>
          <code className="font-mono text-d8-text text-[12px]">debug_act</code>{" "}
          is absent from the Free tool surface — it is not registered, not
          discoverable, and cannot be called. Pro is required to access it.
        </Callout>

        <SectionTitle>Actions</SectionTitle>
        <SimpleTable
          headers={["Action", "Parameters", "What It Does"]}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">
                eval_js
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  expression
                </code>
              </>,
              "Evaluate a JavaScript expression in the specified tab. Returns the result.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                screenshot
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                , optional{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  device_serial
                </code>
              </>,
              "Capture a PNG of the current tab viewport. Pass device_serial to capture from an ADB-connected device instead. Returns base64-encoded image data.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                get_dom
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                , optional{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  selector
                </code>
              </>,
              "Return the rendered HTML for the full page or a scoped CSS selector.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                navigate
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">url</code>
              </>,
              "Navigate the tab to a URL. Call debug_observe with since_checkpoint after to see the resulting network and console output.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                inject_css
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">css</code>
              </>,
              "Inject a CSS string into the tab. Persists until revert_css is called or the tab reloads.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                revert_css
              </code>,
              <code className="font-mono text-d8-text text-[12px]">
                tab_id
              </code>,
              "Remove all CSS injected by previous inject_css calls. Does not affect the page's own styles.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                set_viewport
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  width
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  height
                </code>
                , optional{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  mobile
                </code>
              </>,
              "Set tab viewport dimensions. Pass mobile: true to enable mobile device emulation.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                clear_viewport
              </code>,
              <code className="font-mono text-d8-text text-[12px]">
                tab_id
              </code>,
              "Restore the tab to its default desktop viewport.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                get_perf_metrics
              </code>,
              <code className="font-mono text-d8-text text-[12px]">
                tab_id
              </code>,
              "Return Chrome performance counters for the tab: layout counts, paint counts, JS heap size, and related metrics.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                list_tabs
              </code>,
              "—",
              "Return all tabs currently connected to the daemon with their IDs and URLs. Use this to find a tab_id before issuing other actions.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                network_conditions
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  latency
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  download
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  upload
                </code>
                , optional{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  offline
                </code>
              </>,
              "Simulate network conditions in the tab. Pass offline: true to cut network access entirely.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                storage_inspect
              </code>,
              <code className="font-mono text-d8-text text-[12px]">
                tab_id
              </code>,
              "Return the current state of localStorage and sessionStorage for the tab's origin.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                storage_set
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  storage
                </code>{" "}
                (local | session),{" "}
                <code className="font-mono text-d8-text text-[12px]">key</code>,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  value
                </code>
              </>,
              "Write a key-value pair to the specified storage.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                storage_clear
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                ,{" "}
                <code className="font-mono text-d8-text text-[12px]">
                  storage
                </code>{" "}
                (local | session)
              </>,
              "Clear all keys from the specified storage.",
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">
                element_at_point
              </code>,
              <>
                <code className="font-mono text-d8-text text-[12px]">
                  tab_id
                </code>
                , <code className="font-mono text-d8-text text-[12px]">x</code>,{" "}
                <code className="font-mono text-d8-text text-[12px]">y</code>
              </>,
              "Return the element at a given viewport coordinate. Locate interactive targets before eval_js.",
            ],
          ]}
        />

        <SectionTitle>Typical Call Sequence</SectionTitle>
        <CodeBlock
          code={`1. debug_act list_tabs                           — find the tab_id
2. debug_checkpoint                              — mark the before-state
3. debug_act navigate {tab_id, url}              — trigger the flow
4. debug_observe with since_checkpoint           — read the resulting stream delta
5. debug_act screenshot {tab_id}                 — capture the current state`}
          lang="text"
        />
      </>
    ),
  },
];

export const DOCS_PAGE_BY_SLUG = Object.fromEntries(
  DOCS_PAGES.map((page) => [page.slug, page]),
) as Record<string, DocsPage>;
