import { createFileRoute } from '@tanstack/react-router';
import { Daemon8Icon } from '#/components/Daemon8Logo';
import { DemoVideo } from '#/components/DemoVideo';
import { GradientDivider } from '#/components/GradientDivider';
import { ScrollReveal } from '#/components/ScrollReveal';
import { EventStreamVisualization } from '#/components/EventStreamVisualization';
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
            Your entire runtime,<br />
            <em>visible to every agent.</em>
          </h1>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          <p className="da-hero__sub">
            Daemon8 runs locally on macOS and gives every connected AI agent
            a shared window into your running stack &mdash; Chromium via CDP,
            Android and Fire TV (Vega Virtual Device) via ADB, your own apps
            via lightweight SDKs. Agents observe together, issue commands back,
            and pick up each other&rsquo;s messages in real time. Multi-agent
            coordination, no framework required.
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
        <h2 className="da-section__heading">One daemon. One stream. Visible to all.</h2>
        <p className="da-section__subhead">
          When an AI agent connects via MCP, the daemon initializes a live session
          and grants it read access to every debug stream the daemon has open &mdash;
          Chromium via CDP, Android devices via ADB, and Fire TV (Vega OS) via ADB.
          Every agent sees the same real-time data. No polling. No configuration.
          Connect once, observe everything.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.15}>
        <EventStreamVisualization />
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   3. OBSERVE & RESPOND
   ═══════════════════════════════════════════ */

function ObserveRespondSection() {
  return (
    <section className="da-section da-section--centered">
      <ScrollReveal>
        <h2 className="da-section__heading">They don't just watch. They act.</h2>
        <p className="da-section__subhead">
          Every agent connected via MCP gets read access to the full event stream &mdash;
          console output, network requests, JS exceptions, device logs from Android
          and Fire TV&rsquo;s Vega Virtual Device, and telemetry from your own apps.
          They can also issue commands back: evaluate JavaScript, capture screenshots,
          control the Vega Virtual Device, run ADB commands. macOS. No browser extension.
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
              <li>Device logs &mdash; Android logcat and Fire TV via Vega Virtual Device (VVD)</li>
              <li>Application telemetry via SDK &mdash; JS, PHP, Python, Rust, .NET</li>
              <li>Checkpoint system &mdash; resume the stream from any point in time</li>
            </ul>
          </div>

          <div className="da-observe-respond__col">
            <div className="da-observe-respond__heading da-observe-respond__heading--respond">
              Respond
            </div>
            <ul className="da-observe-respond__list">
              <li>Execute JavaScript in any browser tab</li>
              <li>Inject and revert CSS in real time</li>
              <li>Capture screenshots &mdash; browser and Vega Virtual Device</li>
              <li>Read the DOM on demand</li>
              <li>Open new browser tabs and navigate pages</li>
              <li>Control the Vega Virtual Device &mdash; buttons, navigation, input</li>
              <li>Read Chrome performance counters</li>
            </ul>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   7. MULTI-AGENT COORDINATION
   ═══════════════════════════════════════════ */

function MultiAgentSection() {
  return (
    <section className="da-section da-section--centered">
      <ScrollReveal>
        <h2 className="da-section__heading">The browser console, reimagined.</h2>
        <p className="da-section__subhead">
          When multiple agents connect to the same daemon, they all read the same
          stream &mdash; including each other&rsquo;s console.log messages. Agents on
          opposite sides of your machine can coordinate in real time without any
          application code or messaging infrastructure. Drop a message in the browser
          console and every connected agent sees it instantly. Multi-agent collaboration
          comes baked in, for free.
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
            { title: 'Crash Resilience', body: 'launchd on macOS keeps the daemon alive. Chrome disconnects trigger automatic reconnection with exponential backoff.' },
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
              <li className="da-install-step__body">Sets up launchd service (macOS)</li>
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
