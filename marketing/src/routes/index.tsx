import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Daemon8Icon } from '#/components/Daemon8Logo';
import { GradientDivider } from '#/components/GradientDivider';
import { ScrollReveal } from '#/components/ScrollReveal';
import { seo } from '#/lib/seo';

export const Route = createFileRoute('/')({
  head: () => seo({
    title: 'Daemon8 -- Runtime observation for AI agents',
    description: 'A local runtime observation daemon for AI coding agents. Console, SQL, network, DOM -- streamed to every MCP client simultaneously. Built in Rust.',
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
      <TelemetrySection />
      <HexDivider />
      <BrowserSection />
      <HexDivider />
      <MultiAgentSection />
      <HexDivider />
      <SpeedSection />
      <HexDivider />
      <ADBSection />
      <HexDivider />
      <PricingSection />
      <GradientDivider />
      <FooterCTA />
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

/* --- Hero --- */

const HERO_TERMINAL = `<span class="da-t-prompt">$</span> <span class="da-t-cmd">daemon8 observe</span>
<span class="da-t-ts">[14:32:01.003]</span> <span class="da-t-green">connected</span>  chrome pid=41823 tabs=3
<span class="da-t-ts">[14:32:01.015]</span> <span class="da-t-blue">agent</span>      claude-code joined session
<span class="da-t-ts">[14:32:01.047]</span> <span class="da-t-green">console</span>    User clicked "Add to cart"
<span class="da-t-ts">[14:32:01.048]</span> <span class="da-t-green">sql</span>        SELECT * FROM cart_items WHERE user_id = 42  <span class="da-t-perf">0.3ms</span>
<span class="da-t-ts">[14:32:01.052]</span> <span class="da-t-green">network</span>    POST /api/cart/add 201  <span class="da-t-perf">12ms</span>
<span class="da-t-ts">[14:32:01.089]</span> <span class="da-t-blue">agent</span>      cursor joined session
<span class="da-t-ts">[14:32:01.103]</span> <span class="da-t-green">console</span>    [CartStore] item added, count=3
<span class="da-t-ts">[14:32:01.127]</span> <span class="da-t-blue">\u2192 claude</span>   reading console + sql context
<span class="da-t-ts">[14:32:01.128]</span> <span class="da-t-blue">\u2192 cursor</span>   reading network + console context`;

function Hero() {
  return (
    <section className="da-hero">
      <div className="da-hero__glow" aria-hidden="true" />
      <div className="da-hero__glow da-hero__glow--green" aria-hidden="true" />

      <ScrollReveal>
        <div className="da-hero__logo">
          <Daemon8Icon size={80} />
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
          Give your AI agents<br />
          <em>eyes and ears</em> at runtime.
        </h1>
      </ScrollReveal>

      <ScrollReveal delay={0.2}>
        <p className="da-hero__sub">
          The first local runtime daemon that streams console, network,
          SQL, and browser events to every connected AI agent -- simultaneously,
          in real time. Written in Rust.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.3}>
        <div className="da-hero__actions">
          <form action={STRIPE_CHECKOUT_URL} method="POST" style={{ display: 'inline' }}>
            <button type="submit" className="da-btn da-btn--primary">
              Start Free Trial &mdash; 7 days free
            </button>
          </form>
          <a
            href="https://github.com/havy-tech/daemon8"
            target="_blank"
            rel="noopener noreferrer"
            className="da-btn da-btn--ghost"
          >
            View Source
          </a>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.4}>
        <div className="da-hero__terminal-wrap">
          <Terminal title="daemon8 -- runtime observation">
            <div dangerouslySetInnerHTML={{ __html: HERO_TERMINAL }} />
          </Terminal>
        </div>
      </ScrollReveal>
    </section>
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

/* --- Application Telemetry --- */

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

function TelemetrySection() {
  const [tab, setTab] = useState('js');
  const snippet = SDK_SNIPPETS[tab];

  return (
    <section className="da-section">
      <ScrollReveal>
        <div className="da-direction da-direction--in">
          <span className="da-direction__arrow">&larr;</span> Inbound
        </div>
        <h2 className="da-section__heading">Application Telemetry</h2>
        <p className="da-section__subhead">
          One-liner SDKs for every language. Your app sends observations
          to the daemon over a local socket. Three lines of code. No config files.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div className="da-code-wrap" style={{ marginTop: '2.5rem' }}>
          <div className="da-code-tabs">
            {Object.entries(SDK_SNIPPETS).map(([key, { label }]) => (
              <button
                key={key}
                className={`da-code-tabs__tab${tab === key ? ' da-code-tabs__tab--active' : ''}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div
            className="da-code-panel"
            dangerouslySetInnerHTML={{ __html: snippet.code }}
          />
        </div>
      </ScrollReveal>
    </section>
  );
}

/* --- Browser Observation --- */

const BROWSER_TERMINAL = `<span class="da-t-prompt">$</span> <span class="da-t-cmd">daemon8 chrome connect</span>
<span class="da-t-ts">[14:33:12.001]</span> <span class="da-t-green">cdp</span>        connected to Chrome pid=41823
<span class="da-t-ts">[14:33:12.003]</span> <span class="da-t-green">tab</span>        localhost:3000 -- My App
<span class="da-t-ts">[14:33:12.004]</span> <span class="da-t-green">tab</span>        localhost:3000/dashboard
<span class="da-t-ts">[14:33:12.005]</span> <span class="da-t-green">tab</span>        github.com/havy-tech/daemon8
<span class="da-t-ts">[14:33:12.008]</span> <span class="da-t-muted">listening</span>  console, network, dom on 3 tabs
<span class="da-t-ts">[14:33:14.221]</span> <span class="da-t-green">console</span>    [React] Component mounted: &lt;Dashboard /&gt;
<span class="da-t-ts">[14:33:14.340]</span> <span class="da-t-green">network</span>    GET /api/stats 200  <span class="da-t-perf">45ms</span>
<span class="da-t-ts">[14:33:14.892]</span> <span class="da-t-green">network</span>    GET /api/users?page=1 200  <span class="da-t-perf">23ms</span>
<span class="da-t-ts">[14:33:15.001]</span> <span class="da-t-warn">console</span>    Warning: Each child should have a unique "key" prop
<span class="da-t-ts">[14:33:15.003]</span> <span class="da-t-blue">\u2192 claude</span>   detected React key warning, checking component...`;

function BrowserSection() {
  return (
    <section className="da-section">
      <ScrollReveal>
        <div className="da-direction da-direction--in">
          <span className="da-direction__arrow">&larr;</span> Inbound
        </div>
        <h2 className="da-section__heading">Browser Observation</h2>
        <p className="da-section__subhead">
          Chrome DevTools Protocol. No browser extension. The daemon connects
          directly to Chrome and streams console output, network requests, and DOM
          changes in real time. Resilient reconnection. Survives tab crashes.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div style={{ marginTop: '2.5rem', maxWidth: '720px' }}>
          <Terminal title="daemon8 -- chrome observation">
            <div dangerouslySetInnerHTML={{ __html: BROWSER_TERMINAL }} />
          </Terminal>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.2}>
        <div className="da-feature-grid" style={{ marginTop: '2.5rem' }}>
          {[
            { title: 'Console Output', body: 'Every console.log, warn, error, and info. Structured. Timestamped. Attributed to the originating tab.' },
            { title: 'Network Requests', body: 'URL, method, status, timing, headers. Your agent sees the same waterfall you see in DevTools.' },
            { title: 'DOM Mutations', body: 'Element additions, removals, attribute changes. Watch React re-renders without React DevTools.' },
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

/* --- Multi-Agent Coordination --- */

const AGENT_A_TERMINAL = `<span class="da-t-ts">[14:35:01]</span> <span class="da-t-blue">claude</span>  refactoring CartService...
<span class="da-t-ts">[14:35:03]</span> <span class="da-t-green">sql</span>     query changed: cart_items JOIN products
<span class="da-t-ts">[14:35:04]</span> <span class="da-t-green">console</span> [agent:claude] "Refactored getCart to use JOIN"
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
        <h2 className="da-section__heading">Multi-Agent Coordination</h2>
        <p className="da-section__subhead">
          Two agents. One daemon. Both see the same runtime. They coordinate
          through console.log messages that both can read &mdash; the browser
          becomes a real-time chat channel between agents. No one has built
          this before.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.15}>
        <div className="da-split-terminals" style={{ marginTop: '2.5rem' }}>
          <Terminal title="Agent A -- Claude Code">
            <div dangerouslySetInnerHTML={{ __html: AGENT_A_TERMINAL }} />
          </Terminal>
          <Terminal title="Agent B -- Cursor">
            <div dangerouslySetInnerHTML={{ __html: AGENT_B_TERMINAL }} />
          </Terminal>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.25}>
        <DataFlowVisualization />
      </ScrollReveal>
    </section>
  );
}

/* --- Data Flow Visualization --- */

function DataFlowVisualization() {
  return (
    <svg className="da-flow-viz" viewBox="0 0 800 280" aria-hidden="true" style={{ marginTop: '3rem' }}>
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
        points="400,100 440,120 440,160 400,180 360,160 360,120"
        className="da-flow-viz__hex"
      />
      <text x={400} y={146} textAnchor="middle" className="da-flow-viz__node da-flow-viz__node--agent" fontSize={8}>
        DAEMON
      </text>

      {[
        { x: 80, y: 80, label: 'JS APP' },
        { x: 60, y: 140, label: 'PHP API' },
        { x: 80, y: 200, label: 'CHROME' },
      ].map((node, i) => (
        <g key={node.label}>
          <circle cx={node.x} cy={node.y} r={16} fill="url(#da-viz-green)" />
          <circle cx={node.x} cy={node.y} r={5} fill="#7EE787" />
          <text x={node.x} y={node.y + 28} textAnchor="middle" className="da-flow-viz__node da-flow-viz__node--app">
            {node.label}
          </text>
          <path
            d={`M ${node.x + 20},${node.y} Q ${230},${node.y} ${355},${140}`}
            className="da-flow-line da-flow-line--inbound"
            style={{ animationDelay: `${i * 0.4}s` }}
          />
        </g>
      ))}

      {[
        { x: 720, y: 100, label: 'CLAUDE' },
        { x: 720, y: 180, label: 'CURSOR' },
      ].map((node, i) => (
        <g key={node.label}>
          <circle cx={node.x} cy={node.y} r={14} fill="url(#da-viz-blue)" />
          <circle cx={node.x} cy={node.y} r={4.5} fill="#58A6FF" />
          <text x={node.x} y={node.y + 24} textAnchor="middle" className="da-flow-viz__node da-flow-viz__node--agent">
            {node.label}
          </text>
          <path
            d={`M ${445},${140} Q ${580},${node.y} ${node.x - 20},${node.y}`}
            className="da-flow-line da-flow-line--outbound"
            style={{ animationDelay: `${i * 0.5}s` }}
          />
        </g>
      ))}

      <text x={180} y={30} className="da-flow-viz__node da-flow-viz__node--app" fontSize={7}>
        APPLICATIONS
      </text>
      <text x={640} y={30} className="da-flow-viz__node da-flow-viz__node--agent" fontSize={7}>
        AI AGENTS
      </text>
    </svg>
  );
}

/* --- Speed --- */

function SpeedSection() {
  return (
    <section className="da-section da-section--centered">
      <ScrollReveal>
        <h2 className="da-section__heading">Built in Rust. Measured in microseconds.</h2>
        <p className="da-section__subhead">
          Zero-copy observation pipeline. Bounded channels. No garbage collection pauses.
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
            { title: 'Zero-Copy Pipeline', body: 'Observations flow from ingestion to MCP delivery without allocation. Arc-wrapped buffers shared across all connected agents.' },
            { title: 'Bounded Channels', body: 'Tokio mpsc channels with configurable depth. Back-pressure propagates to senders. No unbounded queues, no OOM surprises.' },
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

/* --- ADB --- */

function ADBSection() {
  return (
    <section className="da-section">
      <ScrollReveal>
        <div className="da-teaser">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div className="da-teaser__title">Android Device Observation</div>
              <span className="da-teaser__badge">Coming Soon</span>
            </div>
            <div className="da-teaser__body">
              Same daemon. Same MCP tools. But for mobile. ADB bridge streams
              logcat, network inspector, and layout hierarchy from physical
              devices and emulators. Your AI agent debugs React Native the same
              way it debugs Chrome.
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

/* --- Pricing --- */

const FEATURES = [
  'Unlimited observations',
  'All 5 language SDKs',
  'Chrome CDP bridge with resilience layer',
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
              <span className="da-price-card__period">/year</span>
            </div>
            <div className="da-price-card__note">
              7-day free trial, then $49/year. License key activated locally. No cloud. No usage limits. No seats.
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

/* --- Footer CTA --- */

const INSTALL_CMD = 'curl -fsSL https://daemon8.ai/install | sh';

function FooterCTA() {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(INSTALL_CMD).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <section className="da-section">
      <ScrollReveal>
        <div className="da-footer-cta">
          <h2 className="da-section__heading" style={{ marginBottom: '0.5rem' }}>
            One daemon. Every agent. Every runtime.
          </h2>
          <p className="da-section__subhead" style={{ marginBottom: '2rem', marginInline: 'auto' }}>
            Install in 30 seconds. Connect your first agent in 60.
          </p>

          <div className="da-footer-cta__install" onClick={handleCopy} title="Copy to clipboard">
            <code>$ {INSTALL_CMD}</code>
            {copied
              ? <span style={{ color: 'var(--da-green)', fontSize: '16px' }}>&#10003;</span>
              : <span style={{ color: 'var(--da-muted)', fontSize: '16px' }}>&#x2398;</span>
            }
          </div>

          <div className="da-footer-cta__links">
            <a
              href="https://github.com/havy-tech/daemon8"
              target="_blank"
              rel="noopener noreferrer"
              className="da-footer-cta__link"
            >
              GitHub
            </a>
            <a
              href="https://github.com/havy-tech/daemon8/tree/main/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="da-footer-cta__link"
            >
              Documentation
            </a>
            <a
              href="https://github.com/havy-tech/daemon8/blob/main/CHANGELOG.md"
              target="_blank"
              rel="noopener noreferrer"
              className="da-footer-cta__link"
            >
              Changelog
            </a>
            <a
              href="https://github.com/havy-tech/daemon8/tree/main/sdks"
              target="_blank"
              rel="noopener noreferrer"
              className="da-footer-cta__link"
            >
              SDK READMEs
            </a>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
