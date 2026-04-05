import { createFileRoute, redirect } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { Daemon8Icon } from '#/components/Daemon8Logo';
import { DemoVideo } from '#/components/DemoVideo';
import { GradientDivider } from '#/components/GradientDivider';
import { ScrollReveal } from '#/components/ScrollReveal';
import { EventStreamVisualization } from '#/components/EventStreamVisualization';
import { seo } from '#/lib/seo';

export const Route = createFileRoute('/')({
  loader: async () => {
    const isMac = await detectMac()
    if (!isMac) throw redirect({ to: '/waitlist' })
  },
  head: () => seo({
    title: 'Daemon8 -- Runtime observation for AI agents',
    description: 'A local runtime daemon that streams console output, network traffic, JS exceptions, application telemetry, and device logs to every connected AI agent. Built in Rust.',
    path: '/',
  }),
  component: Daemon8Page,
});

const detectMac = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest()
  const ua = request?.headers.get('user-agent') ?? ''
  return /Macintosh|Mac OS X/.test(ua)
});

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
            via lightweight SDKs.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.3}>
          <div className="da-hero__actions">
            <a href="/login" className="da-btn da-btn--primary">
              Start Free Trial
            </a>
            <a href="/login" className="da-btn da-btn--ghost">
              Get Started
            </a>
          </div>
        </ScrollReveal>
      </div>

      <ScrollReveal delay={0.2}>
        <div className="da-hero__video">
          <DemoVideo
              title="Multi-agent coordination in action"
              description="VIDEO: Screen recording of 3 Claude Code terminal sessions side-by-side. Each agent writes console.log messages that the others can read via daemon8. Show them coordinating on a shared task -- one agent refactors code, another watches for regressions in the browser, a third monitors network requests. Real-time DOM changes visible in a browser window. 30-60 seconds. Landscape 16:9."
              src="/vids/daemon8-basic-bug-demo.mov"
              poster="/poster.svg"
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
        <div className="da-or-panels">
          <div className="da-or-panel da-or-panel--observe">
            <div className="da-or-panel__label">Observe</div>
            <ul className="da-or-panel__list">
              <li>Console output &mdash; log, warn, error, info, debug</li>
              <li>Network requests &mdash; method, URL, status, timing</li>
              <li>JS exceptions with full stack traces</li>
              <li>Page lifecycle events and tab management</li>
              <li>Device logs &mdash; Android logcat and Fire TV via Vega Virtual Device</li>
              <li>Application telemetry via SDK &mdash; JS, PHP, Python, Rust, .NET</li>
              <li>Checkpoint system &mdash; resume the stream from any point in time</li>
            </ul>
          </div>

          <div className="da-or-panel da-or-panel--respond">
            <div className="da-or-panel__label">Respond</div>
            <ul className="da-or-panel__list">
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
            src="/vids/daemon8-pong-demo.mov"
            poster="/poster.svg"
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
        <div className="da-feature-grid da-feature-grid--2col" style={{ marginTop: '2rem' }}>
          {[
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
  'launchd service management',
  'Updates for 1 year',
];

function PricingSection() {
  return (
    <section id="pricing" className="da-section">
      <ScrollReveal>
        <div className="da-pricing">
          <div className="da-price-card">
            <div className="da-price-card__name">Daemon8</div>
            <div className="da-price-card__trial-badge">Free 7-day trial</div>
            <div className="da-price-card__amount">
              <span className="da-price-card__dollar">$</span>
              <span className="da-price-card__value">49</span>
              <span className="da-price-card__period">/device/year</span>
            </div>
            <div className="da-price-card__note">
              Free 7-day trial. No credit card required.
              $49 per device per year after trial. License key activated
              locally. No cloud. No usage limits.
            </div>
            <ul className="da-price-card__features">
              {FEATURES.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <a href="/login" className="da-price-card__cta">
              Start Free Trial
            </a>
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
        <a href="https://havy.tech/contact" className="da-footer__link">Contact</a>
        <a href="/privacy" className="da-footer__link">Privacy</a>
        <a href="/terms" className="da-footer__link">Terms</a>
      </div>
      <div className="da-footer__copyright">
        &copy; 2026 <a href="https://havy.tech" className="da-footer__company">Havy.tech LLC</a>
      </div>
    </footer>
  );
}
