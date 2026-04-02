import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Daemon8Icon } from '#/components/Daemon8Logo';
import { DemoVideo } from '#/components/DemoVideo';
import { GradientDivider } from '#/components/GradientDivider';
import { ScrollReveal } from '#/components/ScrollReveal';
import { seo } from '#/lib/seo';

export const Route = createFileRoute('/')({
  head: () => seo({
    title: 'Daemon8 -- Runtime observation for AI agents',
    description: 'A local runtime daemon that streams console output, network traffic, JS exceptions, application telemetry, and device logs to every connected AI agent. Built in Rust.',
    path: '/',
  }),
  component: Daemon8Page,
});

const STRIPE_CHECKOUT_URL = '/api/stripe/checkout';

function Daemon8Page() {
  return (
    <>
      <Hero />
      <HexDivider />
      <ArchitectureSection />
      <HexDivider />
      <ObserveRespondSection />
      <HexDivider />
      <SourcesSection />
      <HexDivider />
      <MultiAgentSection />
      <HexDivider />
      <SpeedSection />
      <HexDivider />
      <InstallSection />
      <HexDivider />
      <PricingSection />
      <GradientDivider />
      <Footer />
    </>
  );
}

/* --- Hex Divider --- */

function HexDivider() {
  return (
    <div className="da-hex-divider">
      <div className="da-hex-divider__line" />
      <div className="da-hex-divider__icon" />
      <div className="da-hex-divider__line" />
    </div>
  );
}

/* --- Terminal Component --- */

function Terminal({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="da-terminal">
      <div className="da-terminal__header">
        <span className="da-terminal__dot da-terminal__dot--red" />
        <span className="da-terminal__dot da-terminal__dot--yellow" />
        <span className="da-terminal__dot da-terminal__dot--green" />
        <span className="da-terminal__title">{title}</span>
      </div>
      <div className="da-terminal__body">{children}</div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   1. HERO
   ═══════════════════════════════════════════ */

function Hero() {
  return (
    <section className="da-hero">
      <div className="da-hero__glow" aria-hidden="true" />
      <div className="da-hero__glow da-hero__glow--green" aria-hidden="true" />

      <div className="da-hero__content">
        <ScrollReveal>
          <div className="da-hero__logo">
            <Daemon8Icon size={64} />
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.1}>
          <div className="da-pulse">
            <span className="da-pulse__dot" />
            <span className="da-pulse__text">Daemon Running</span>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.15}>
          <h1 className="da-hero__headline">
            Your AI agents just learned<br />
            <em>to talk to each other.</em>
          </h1>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          <p className="da-hero__sub">
            Daemon8 turns the browser console into a real-time coordination
            channel between AI agents. They observe. They respond. They
            collaborate &mdash; all through one local daemon. No browser
            extension. Direct connection. Built in Rust.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.3}>
          <div className="da-hero__actions">
            <form action={STRIPE_CHECKOUT_URL} method="POST" style={{ display: 'inline' }}>
              <button type="submit" className="da-btn da-btn--primary">
                Start Free Trial &mdash; 7 days free
              </button>
            </form>
            <a href="#install" className="da-btn da-btn--ghost">
              Download
            </a>
          </div>
        </ScrollReveal>
      </div>

      <ScrollReveal delay={0.2}>
        <div className="da-hero__video">
          <DemoVideo
              title="Multi-agent coordination in action"
              description="VIDEO: Screen recording of 3 Claude Code terminal sessions side-by-side. Each agent writes console.log messages that the others can read via daemon8. Show them coordinating on a shared task -- one agent refactors code, another watches for regressions in the browser, a third monitors network requests. Real-time DOM changes visible in a browser window. 30-60 seconds. Landscape 16:9."
            />
        </div>
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   2. ARCHITECTURE
   ═══════════════════════════════════════════ */

function ArchitectureSection() {
  return (
    <section className="da-section da-section--centered">
      <ScrollReveal>
        <h2 className="da-section__heading">One daemon. Every source. Every agent.</h2>
        <p className="da-section__subhead">
          Daemon8 connects to your running applications, browsers, and
          devices &mdash; then streams every event to every AI agent on your
          machine, simultaneously. Agents can also send commands back.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.15}>
        <DataFlowVisualization />
      </ScrollReveal>

      <ScrollReveal delay={0.25}>
        <div className="da-source-cards">
          {[
            { title: 'Chrome', body: 'Direct CDP connection. Console output, network requests, JS exceptions, page lifecycle. No browser extension -- orders of magnitude faster.' },
            { title: 'Devices', body: 'Android and Fire TV (Vega OS) via ADB. Logcat, device logs, screenshots. Auto-detects connected devices.' },
            { title: 'Your App', body: 'SDKs for JavaScript, PHP, Python, Rust, and .NET. Three lines of code. No config files.' },
          ].map((f) => (
            <div className="da-hex-card" key={f.title}>
              <div className="da-hex-card__title">{f.title}</div>
              <div className="da-hex-card__body">{f.body}</div>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}

/* --- Data Flow Visualization --- */

function DataFlowVisualization() {
  return (
    <svg className="da-flow-viz" viewBox="0 0 800 340" aria-hidden="true" style={{ marginTop: '3rem' }}>
      <defs>
        <radialGradient id="da-viz-green">
          <stop offset="0%" stopColor="#7EE787" stopOpacity={0.5} />
          <stop offset="100%" stopColor="#7EE787" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="da-viz-blue">
          <stop offset="0%" stopColor="#58A6FF" stopOpacity={0.5} />
          <stop offset="100%" stopColor="#58A6FF" stopOpacity={0} />
        </radialGradient>
      </defs>

      <polygon
        points="400,120 440,140 440,180 400,200 360,180 360,140"
        className="da-flow-viz__hex"
      />
      <text x={400} y={166} textAnchor="middle" className="da-flow-viz__node da-flow-viz__node--agent" fontSize={8}>
        DAEMON
      </text>

      {[
        { x: 80, y: 60, label: 'JS APP' },
        { x: 60, y: 130, label: 'PHP API' },
        { x: 80, y: 200, label: 'CHROME' },
        { x: 60, y: 270, label: 'ANDROID' },
        { x: 80, y: 310, label: 'FIRE TV' },
      ].map((node, i) => (
        <g key={node.label}>
          <circle cx={node.x} cy={node.y} r={16} fill="url(#da-viz-green)" />
          <circle cx={node.x} cy={node.y} r={5} fill="#7EE787" />
          <text x={node.x} y={node.y + 28} textAnchor="middle" className="da-flow-viz__node da-flow-viz__node--app">
            {node.label}
          </text>
          <path
            d={`M ${node.x + 20},${node.y} Q ${230},${node.y} ${355},${160}`}
            className="da-flow-line da-flow-line--inbound"
            style={{ animationDelay: `${i * 0.3}s` }}
          />
        </g>
      ))}

      {[
        { x: 720, y: 120, label: 'CLAUDE' },
        { x: 720, y: 200, label: 'CURSOR' },
      ].map((node, i) => (
        <g key={node.label}>
          <circle cx={node.x} cy={node.y} r={14} fill="url(#da-viz-blue)" />
          <circle cx={node.x} cy={node.y} r={4.5} fill="#58A6FF" />
          <text x={node.x} y={node.y + 24} textAnchor="middle" className="da-flow-viz__node da-flow-viz__node--agent">
            {node.label}
          </text>
          <path
            d={`M ${445},${160} Q ${580},${node.y} ${node.x - 20},${node.y}`}
            className="da-flow-line da-flow-line--outbound"
            style={{ animationDelay: `${i * 0.5}s` }}
          />
          <path
            d={`M ${node.x - 20},${node.y + 8} Q ${580},${node.y + 16} ${445},${168}`}
            className="da-flow-line da-flow-line--inbound"
            style={{ animationDelay: `${i * 0.5 + 0.8}s` }}
          />
        </g>
      ))}

      <text x={180} y={24} className="da-flow-viz__node da-flow-viz__node--app" fontSize={7}>
        SOURCES
      </text>
      <text x={640} y={74} className="da-flow-viz__node da-flow-viz__node--agent" fontSize={7}>
        AI AGENTS
      </text>
    </svg>
  );
}

/* ═══════════════════════════════════════════
   3. OBSERVE & RESPOND
   ═══════════════════════════════════════════ */

function ObserveRespondSection() {
  return (
    <section className="da-section">
      <ScrollReveal>
        <h2 className="da-section__heading">They don't just watch. They act.</h2>
        <p className="da-section__subhead">
          Every connected agent sees the full event stream in real time.
          But observation is only half the story &mdash; agents can send
          commands back to the source, making changes as they go.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.15}>
        <div className="da-observe-respond">
          <div className="da-observe-respond__col">
            <div className="da-observe-respond__heading da-observe-respond__heading--observe">
              Observe
            </div>
            <ul className="da-observe-respond__list">
              <li>Console output &mdash; log, warn, error, info, debug</li>
              <li>Network requests &mdash; method, URL, status, timing</li>
              <li>JS exceptions with full stack traces</li>
              <li>Page lifecycle events and tab management</li>
              <li>Device logs &mdash; logcat and Fire TV (Vega OS) loggingctl</li>
              <li>Application telemetry from your SDKs</li>
              <li>Checkpoint system &mdash; pick up the stream from any point in time</li>
            </ul>
          </div>

          <div className="da-observe-respond__col">
            <div className="da-observe-respond__heading da-observe-respond__heading--respond">
              Respond
            </div>
            <ul className="da-observe-respond__list">
              <li>Execute JavaScript in any browser tab</li>
              <li>Inject and revert CSS in real time</li>
              <li>Capture screenshots &mdash; browser and devices</li>
              <li>Read the DOM on demand</li>
              <li>Open new browser tabs and navigate pages</li>
              <li>Control device emulators &mdash; press buttons, navigate</li>
              <li>Read Chrome performance counters</li>
            </ul>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   4. SOURCES (Chrome + Devices + SDK -- tabbed)
   ═══════════════════════════════════════════ */

const SDK_SNIPPETS: Record<string, { label: string; code: string }> = {
  js: {
    label: 'JavaScript',
    code: `<span class="da-t-kw">import</span> { daemon8 } <span class="da-t-kw">from</span> <span class="da-t-str">'@daemon8/sdk'</span>;

daemon8.<span class="da-t-fn">query</span>(<span class="da-t-str">'SELECT * FROM users'</span>, <span class="da-t-num">2.3</span>);
daemon8.<span class="da-t-fn">log</span>(<span class="da-t-str">'checkout started'</span>);
daemon8.<span class="da-t-fn">send</span>({ <span class="da-t-fn">queue_depth</span>: <span class="da-t-num">147</span> });`,
  },
  php: {
    label: 'PHP',
    code: `<span class="da-t-kw">use</span> Daemon8\\Daemon8;

Daemon8::<span class="da-t-fn">query</span>(<span class="da-t-str">'SELECT * FROM users'</span>, <span class="da-t-num">2.3</span>);
Daemon8::<span class="da-t-fn">log</span>(<span class="da-t-str">'checkout started'</span>);
Daemon8::<span class="da-t-fn">send</span>([<span class="da-t-str">'queue_depth'</span> => <span class="da-t-num">147</span>]);`,
  },
  python: {
    label: 'Python',
    code: `<span class="da-t-kw">from</span> daemon8 <span class="da-t-kw">import</span> query, log, send

<span class="da-t-fn">query</span>(<span class="da-t-str">"SELECT * FROM users"</span>, <span class="da-t-num">2.3</span>)
<span class="da-t-fn">log</span>(<span class="da-t-str">"checkout started"</span>)
<span class="da-t-fn">send</span>({<span class="da-t-str">"queue_depth"</span>: <span class="da-t-num">147</span>})`,
  },
  rust: {
    label: 'Rust',
    code: `<span class="da-t-kw">use</span> daemon8_sdk::{query, log, send};

<span class="da-t-fn">query</span>(<span class="da-t-str">"SELECT * FROM users"</span>, <span class="da-t-num">2.3</span>);
<span class="da-t-fn">log</span>(<span class="da-t-str">"checkout started"</span>);
<span class="da-t-fn">send</span>(json!({<span class="da-t-str">"queue_depth"</span>: <span class="da-t-num">147</span>}), <span class="da-t-str">"debug"</span>, None, None, None);`,
  },
  dotnet: {
    label: '.NET',
    code: `<span class="da-t-kw">using</span> Daemon8;

Daemon8.<span class="da-t-fn">Query</span>(<span class="da-t-str">"SELECT * FROM users"</span>, <span class="da-t-num">2.3</span>);
Daemon8.<span class="da-t-fn">Log</span>(<span class="da-t-str">"checkout started"</span>);
Daemon8.<span class="da-t-fn">Send</span>(<span class="da-t-kw">new</span> { <span class="da-t-fn">queue_depth</span> = <span class="da-t-num">147</span> });`,
  },
};

function SourcesSection() {
  const [source, setSource] = useState<'chrome' | 'devices' | 'sdk'>('chrome');
  const [sdkTab, setSdkTab] = useState('js');
  const sdkSnippet = SDK_SNIPPETS[sdkTab];

  return (
    <section className="da-section">
      <ScrollReveal>
        <h2 className="da-section__heading">Connect to anything.</h2>
        <p className="da-section__subhead">
          Three input sources. One daemon. Every event streamed to every agent.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div className="da-source-tabs" style={{ marginTop: '2rem' }}>
          <button
            className={`da-source-tabs__tab${source === 'chrome' ? ' da-source-tabs__tab--active' : ''}`}
            onClick={() => setSource('chrome')}
          >
            Chrome
          </button>
          <button
            className={`da-source-tabs__tab${source === 'devices' ? ' da-source-tabs__tab--active' : ''}`}
            onClick={() => setSource('devices')}
          >
            Devices
          </button>
          <button
            className={`da-source-tabs__tab${source === 'sdk' ? ' da-source-tabs__tab--active' : ''}`}
            onClick={() => setSource('sdk')}
          >
            Your App
          </button>
        </div>

        {source === 'chrome' && (
          <div>
            <p className="da-section__subhead" style={{ marginBottom: '1.5rem' }}>
              This is not another browser extension. Daemon8 connects directly
              to Chrome via DevTools Protocol &mdash; a raw, low-level connection
              that's orders of magnitude faster than any extension-based approach.
              Four agents managing four windows. Or eight. Or twenty. However many you need.
            </p>
            <DemoVideo
              title="Chrome observation -- console, network, exceptions"
              description="VIDEO: Screen recording showing daemon8 connected to Chrome. Left side: terminal with daemon8 output streaming console logs and network requests. Right side: a web app in Chrome being used. Show a JS exception appearing in daemon8 output with full stack trace, then an agent reacting -- evaluating JS to fix the issue or injecting CSS. Emphasize the direct CDP connection speed. 20-40 seconds. Landscape 16:9."
            />
            <div className="da-feature-grid" style={{ marginTop: '1.5rem' }}>
              {[
                { title: 'Console Output', body: 'Every console.log, warn, error, and info. Structured. Timestamped. Attributed to the originating tab.' },
                { title: 'Network Requests', body: 'URL, method, status, timing, headers. Your agent sees the same waterfall you see in DevTools.' },
                { title: 'Active Inspection', body: 'Evaluate JavaScript, capture screenshots, inject CSS, read the DOM on demand. Your agent can look at anything in the browser.' },
              ].map((f) => (
                <div className="da-hex-card" key={f.title}>
                  <div className="da-hex-card__title">{f.title}</div>
                  <div className="da-hex-card__body">{f.body}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {source === 'devices' && (
          <div>
            <p className="da-section__subhead" style={{ marginBottom: '1.5rem' }}>
              ADB bridge for Android and Fire TV (Vega OS). The daemon
              auto-detects connected devices, streams logs as observations,
              and captures screenshots. Your agent can issue commands in real time.
            </p>
            <DemoVideo
              title="Fire TV (Vega OS) -- real-time device control"
              description="VIDEO: Screen recording of the Fire TV (Vega OS) emulator on screen. Daemon8 terminal output showing device logs streaming in real time. An AI agent takes a screenshot of the emulator, reads the screen content, then issues ADB commands to navigate the UI -- pressing buttons, scrolling, launching apps. Show the agent reacting to loggingctl output. 20-40 seconds. Landscape 16:9."
            />
            <div className="da-feature-grid" style={{ marginTop: '1.5rem' }}>
              {[
                { title: 'Auto-Detection', body: 'Plug in a device or start an emulator. The daemon finds it, identifies the platform, and starts streaming.' },
                { title: 'Device Logs', body: 'Logcat and Fire TV (Vega OS) logging streamed as observations. Your AI agent reads device logs the same way it reads console output.' },
                { title: 'Screenshots', body: 'Capture device screenshots on demand. Host window capture for emulators, ADB capture for physical devices.' },
              ].map((f) => (
                <div className="da-hex-card" key={f.title}>
                  <div className="da-hex-card__title">{f.title}</div>
                  <div className="da-hex-card__body">{f.body}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {source === 'sdk' && (
          <div>
            <p className="da-section__subhead" style={{ marginBottom: '1.5rem' }}>
              Drop-in SDKs for every language. Your app sends observations
              to the daemon over HTTP, UDP, or Unix socket. Three lines of code.
              No config files.
            </p>
            <div className="da-code-wrap">
              <div className="da-code-tabs">
                {Object.entries(SDK_SNIPPETS).map(([key, { label }]) => (
                  <button
                    key={key}
                    className={`da-code-tabs__tab${sdkTab === key ? ' da-code-tabs__tab--active' : ''}`}
                    onClick={() => setSdkTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div
                className="da-code-panel"
                dangerouslySetInnerHTML={{ __html: sdkSnippet.code }}
              />
            </div>
          </div>
        )}
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   7. MULTI-AGENT COORDINATION
   ═══════════════════════════════════════════ */

const AGENT_A_TERMINAL = `<span class="da-t-ts">[14:35:01]</span> <span class="da-t-blue">claude</span>  refactoring CartService...
<span class="da-t-ts">[14:35:03]</span> <span class="da-t-green">console</span> [agent:claude] "Refactored getCart query"
<span class="da-t-ts">[14:35:05]</span> <span class="da-t-green">console</span> [agent:cursor] "Seeing 500 on /api/cart"
<span class="da-t-ts">[14:35:06]</span> <span class="da-t-blue">claude</span>  reading cursor's console message...
<span class="da-t-ts">[14:35:07]</span> <span class="da-t-blue">claude</span>  fixing missing column alias`;

const AGENT_B_TERMINAL = `<span class="da-t-ts">[14:35:01]</span> <span class="da-t-blue">cursor</span>  watching frontend for regressions
<span class="da-t-ts">[14:35:04]</span> <span class="da-t-warn">network</span> POST /api/cart 500  <span class="da-t-perf">3ms</span>
<span class="da-t-ts">[14:35:04]</span> <span class="da-t-kw">error</span>   Column "price" not found
<span class="da-t-ts">[14:35:05]</span> <span class="da-t-green">console</span> [agent:cursor] "Seeing 500 on /api/cart"
<span class="da-t-ts">[14:35:08]</span> <span class="da-t-green">network</span> POST /api/cart 201  <span class="da-t-perf">8ms</span>
<span class="da-t-ts">[14:35:08]</span> <span class="da-t-blue">cursor</span>  regression resolved, resuming watch`;

function MultiAgentSection() {
  return (
    <section className="da-section">
      <ScrollReveal>
        <div className="da-direction da-direction--out">
          <span className="da-direction__arrow">&rarr;</span> Outbound
        </div>
        <h2 className="da-section__heading">The browser console, reimagined.</h2>
        <p className="da-section__subhead">
          Two agents. One daemon. Both see the same runtime. They coordinate
          through console.log messages that both can read &mdash; the browser
          becomes a real-time coordination channel between agents. First of its kind.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div style={{ marginTop: '2.5rem' }}>
          <DemoVideo
            title="Multi-agent coordination via browser console"
            description="VIDEO: Focused demo of 2 agents coordinating through the browser console. Split screen: Agent A (Claude) and Agent B (Cursor) terminals, with a browser window visible. Agent A writes a console.log message, Agent B reads it via daemon8 and responds. Show the back-and-forth conversation happening through console messages. Emphasize that this is a new communication primitive. 20-30 seconds. Landscape 16:9."
          />
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.15}>
        <div className="da-split-terminals" style={{ marginTop: '2rem' }}>
          <Terminal title="Agent A -- Claude Code">
            <div dangerouslySetInnerHTML={{ __html: AGENT_A_TERMINAL }} />
          </Terminal>
          <Terminal title="Agent B -- Cursor">
            <div dangerouslySetInnerHTML={{ __html: AGENT_B_TERMINAL }} />
          </Terminal>
        </div>
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   8. SPEED
   ═══════════════════════════════════════════ */

function SpeedSection() {
  return (
    <section className="da-section da-section--centered">
      <ScrollReveal>
        <h2 className="da-section__heading">Built in Rust. Measured in microseconds.</h2>
        <p className="da-section__subhead">
          Native Rust performance. No garbage collection pauses.
          The daemon processes observations faster than your app can produce them.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div className="da-stats">
          <div className="da-stat">
            <div className="da-stat__value">&lt;1ms</div>
            <div className="da-stat__label">Ingestion Latency</div>
          </div>
          <div className="da-stat">
            <div className="da-stat__value da-stat__value--green">50K</div>
            <div className="da-stat__label">Events / Second</div>
          </div>
          <div className="da-stat">
            <div className="da-stat__value">~8MB</div>
            <div className="da-stat__label">Memory Footprint</div>
          </div>
          <div className="da-stat">
            <div className="da-stat__value da-stat__value--green">&infin;</div>
            <div className="da-stat__label">Concurrent Agents</div>
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.2}>
        <div className="da-feature-grid--2col da-feature-grid" style={{ marginTop: '2rem' }}>
          {[
            { title: 'Zero-Copy Pipeline', body: 'Observations flow from ingestion to MCP delivery without unnecessary copies. Built for throughput.' },
            { title: 'Back-Pressure Safe', body: 'Configurable pipeline depth. Back-pressure propagates to senders. No unbounded queues, no OOM surprises.' },
            { title: 'Crash Resilience', body: 'launchd (macOS) and systemd (Linux) keep the daemon alive. Chrome disconnects trigger automatic reconnection with exponential backoff.' },
            { title: 'Hot Reload', body: 'Configuration changes apply without restart. New SDK connections register instantly. Agent sessions are additive -- connect or disconnect at any time.' },
          ].map((f) => (
            <div className="da-hex-card" key={f.title}>
              <div className="da-hex-card__title">{f.title}</div>
              <div className="da-hex-card__body">{f.body}</div>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   9. INSTALL
   ═══════════════════════════════════════════ */

function InstallSection() {
  return (
    <section id="install" className="da-section">
      <ScrollReveal>
        <h2 className="da-section__heading">Get Started</h2>
        <p className="da-section__subhead">
          Download the binary. Run the installer. Your daemon is running in under a minute.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div className="da-install-steps">
          <div className="da-install-step">
            <div className="da-install-step__number">Step 1</div>
            <div className="da-install-step__title">Download</div>
            <div className="da-download-btns">
              <a className="da-download-btn" href="https://daemon8.ai/releases/latest/daemon8-macos-arm64.tar.gz">
                macOS (Apple Silicon)
              </a>
              <a className="da-download-btn" href="https://daemon8.ai/releases/latest/daemon8-macos-x86_64.tar.gz">
                macOS (Intel)
              </a>
              <a className="da-download-btn" href="https://daemon8.ai/releases/latest/daemon8-linux-x86_64.tar.gz">
                Linux (x86_64)
              </a>
              <a className="da-download-btn" href="https://daemon8.ai/releases/latest/daemon8-linux-arm64.tar.gz">
                Linux (ARM)
              </a>
            </div>
          </div>

          <div className="da-install-step">
            <div className="da-install-step__number">Step 2</div>
            <div className="da-install-step__title">Install</div>
            <div className="da-install-step__body">
              <Terminal title="terminal">
                <span>$ daemon8 install</span>
              </Terminal>
            </div>
            <ul style={{ listStyle: 'none', padding: 0, marginTop: '0.75rem' }}>
              <li className="da-install-step__body">Places binary in your PATH</li>
              <li className="da-install-step__body">Sets up launchd (macOS) or systemd (Linux) service</li>
              <li className="da-install-step__body">Prompts for your license key</li>
            </ul>
          </div>

          <div className="da-install-step">
            <div className="da-install-step__number">Step 3</div>
            <div className="da-install-step__title">macOS Permissions</div>
            <div className="da-platform-note">
              <div className="da-platform-note__label">1. Gatekeeper</div>
              <div className="da-platform-note__text">
                macOS will block the binary the first time you run it:
                "daemon8 cannot be opened because the developer cannot be
                verified." Open <strong>System Settings &gt; Privacy &amp;
                Security</strong>, scroll down, and click <strong>"Allow
                Anyway"</strong> next to the daemon8 warning.
              </div>
            </div>
            <div className="da-platform-note" style={{ marginTop: '0.5rem' }}>
              <div className="da-platform-note__label">2. App Management</div>
              <div className="da-platform-note__text">
                When daemon8 installs itself to your PATH, macOS will ask
                you to allow it under <strong>System Settings &gt; Privacy
                &amp; Security &gt; App Management</strong>. Toggle daemon8
                on to let it place the binary and manage the background service.
              </div>
            </div>
            <div className="da-platform-note" style={{ marginTop: '0.5rem' }}>
              <div className="da-platform-note__label">3. Network</div>
              <div className="da-platform-note__text">
                On first launch, macOS may ask to allow incoming network
                connections. Click <strong>Allow</strong> &mdash; the daemon
                only binds to localhost (port 9077), so nothing is exposed
                to your network.
              </div>
            </div>
            <div className="da-platform-note" style={{ marginTop: '0.5rem', borderLeftColor: 'var(--da-green)' }}>
              <div className="da-platform-note__label" style={{ color: 'var(--da-green)' }}>Linux</div>
              <div className="da-platform-note__text">
                No special permissions required. The daemon runs as a
                user-level systemd service on localhost.
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   10. PRICING
   ═══════════════════════════════════════════ */

const FEATURES = [
  'Unlimited observations',
  'All 5 language SDKs',
  'Chrome CDP bridge with resilience layer',
  'ADB / Fire TV (Vega OS) device observation',
  'Device screenshots',
  'Multi-session MCP (unlimited concurrent agents)',
  'launchd / systemd service management',
  'Updates for 1 year',
];

function PricingSection() {
  return (
    <section id="pricing" className="da-section">
      <ScrollReveal>
        <div className="da-pricing">
          <div className="da-price-card">
            <div className="da-price-card__name">Daemon8</div>
            <div className="da-price-card__trial-badge">7-day free trial</div>
            <div className="da-price-card__amount">
              <span className="da-price-card__dollar">$</span>
              <span className="da-price-card__value">49</span>
              <span className="da-price-card__period">/device</span>
            </div>
            <div className="da-price-card__note">
              7-day free trial, then $49 per device. License key activated
              locally. No cloud. No usage limits.
            </div>
            <ul className="da-price-card__features">
              {FEATURES.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <form action={STRIPE_CHECKOUT_URL} method="POST">
              <button type="submit" className="da-price-card__cta">
                Start Free Trial
              </button>
            </form>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   11. FOOTER
   ═══════════════════════════════════════════ */

function Footer() {
  return (
    <footer className="da-footer">
      <div className="da-footer__links">
        <a href="https://daemon8.ai/docs" className="da-footer__link">Documentation</a>
        <a href="https://daemon8.ai/changelog" className="da-footer__link">Changelog</a>
        <a href="https://daemon8.ai/docs/sdks" className="da-footer__link">SDKs</a>
        <a href="mailto:support@daemon8.ai" className="da-footer__link">Support</a>
      </div>
      <div className="da-footer__copyright">
        &copy; 2026 Havy Technologies
      </div>
    </footer>
  );
}
