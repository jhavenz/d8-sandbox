import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { Daemon8Icon } from '#/components/Daemon8Logo';
import { DemoVideo } from '#/components/DemoVideo';
import { GradientDivider } from '#/components/GradientDivider';
import { ScrollReveal } from '#/components/ScrollReveal';
import { EventStreamVisualization } from '#/components/EventStreamVisualization';
import { seo } from '#/lib/seo';
import { jsonLd, webApplicationSchema, faqPageSchema } from '#/lib/structured-data';

export const Route = createFileRoute('/')({
  loader: async () => {
    const isMac = await detectMac()
    return { isMac }
  },
  head: () => {
    const base = seo({
      title: 'Daemon8 -- Runtime observation for AI agents',
      description: 'A local daemon that captures browser console, network traffic, exceptions, and application logs -- then makes them available to every connected AI coding agent. Built in Rust.',
      path: '/',
    })
    return {
      ...base,
      meta: [
        ...base.meta,
        jsonLd(webApplicationSchema()),
        jsonLd(faqPageSchema(FAQS)),
      ],
    }
  },
  component: Daemon8Page,
});

const detectMac = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest()
  const ua = request?.headers.get('user-agent') ?? ''
  if (/bot|crawl|spider|googlebot|bingbot|slurp|duckduckbot|facebookexternalhit|twitterbot/i.test(ua)) {
    return true
  }
  return /Macintosh|Mac OS X/.test(ua)
});

function Daemon8Page() {
  const { isMac } = Route.useLoaderData()

  return (
    <>
      <Hero isMac={isMac} />
      <HexDivider />
      <ObserveRespondSection />
      <HexDivider />
      <MultiAgentSection />
      <HexDivider />
      <SpeedSection />
      <HexDivider />
      <FAQSection />
      <HexDivider />
      <PricingSection isMac={isMac} />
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

function Hero({ isMac }: { isMac: boolean }) {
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

        <ScrollReveal delay={0.15}>
          <h1 className="da-hero__headline">
            HQ, For Agents.
          </h1>
          <p className="da-hero__tagline">Observe <span className="da-hero__inf">&infin;</span> Respond</p>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          <p className="da-hero__sub">
            Air traffic needs a tower. Soldiers need a command post.
            Astronauts need mission control.<br />
            <em className="da-hero__kicker">Agents need Daemon8.</em>
          </p>
          <p className="da-hero__sub">
            A centralized stream from anywhere on your machine that any number
            of agents can observe and respond to. Each response feeds back
            into the stream &mdash; a recursive force multiplier with
            compounding returns.
          </p>
          <p className="da-hero__sub da-hero__sub--punchy">
            A Rust-powered, local-first, provider-agnostic, MCP server offering a foundational paradigm shift in how you approach agentic programming.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.3}>
          <div className="da-hero__actions">
            {isMac ? (
              <a href="/login" className="da-btn da-btn--primary">
                Try it out
              </a>
            ) : (
              <div className="da-hero__cta-wrap">
                <a href="/waitlist" className="da-btn da-btn--primary">
                  Join the Mailing List
                </a>
                <p className="da-hero__platform-hint">macOS only at launch. We&rsquo;ll notify you when your platform is supported.</p>
              </div>
            )}
          </div>
        </ScrollReveal>
      </div>

      <ScrollReveal delay={0.2}>
        <div className="da-hero__video">
          <p className="da-video-hint">Starting simple: an agent iterates by seeing and sending requests to the browser.</p>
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
   2. OBSERVE & RESPOND
   ═══════════════════════════════════════════ */

function ObserveRespondSection() {
  return (
    <section className="da-section da-section--centered">
      <ScrollReveal>
        <p className="da-section__lead">There&rsquo;s nowhere for agents to look while your code runs. Daemon8 changes that.</p>
        <h2 className="da-section__heading">Observe. Respond.</h2>
        <p className="da-section__subhead">
          Console output, network traffic, exceptions, and anything
          contextually useful &mdash; captured into one place that every
          agent can query, regardless of provider. Agents don&rsquo;t just
          read. They respond &mdash; run JavaScript, capture screenshots,
          inject CSS, inspect the DOM. No browser extension. No per-tool setup.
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
              <li>Device logs &mdash; Android and Fire TV</li>
              <li>Application output via HTTP &mdash; any language</li>
              <li>Checkpoint system &mdash; resume from any point</li>
            </ul>
          </div>

          <div className="da-or-panel da-or-panel--respond">
            <div className="da-or-panel__label">Respond</div>
            <ul className="da-or-panel__list">
              <li>Execute JavaScript in any browser tab</li>
              <li>Inject and revert CSS</li>
              <li>Capture screenshots &mdash; browser and device</li>
              <li>Read the DOM on demand</li>
              <li>Open and navigate browser tabs</li>
              <li>Control connected devices</li>
              <li>Read performance counters</li>
            </ul>
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.2}>
        <EventStreamVisualization />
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
        <p className="da-section__lead">What if every agent could see what every other agent just found?</p>
        <h2 className="da-section__heading">Agents talk to each other.</h2>
        <p className="da-section__subhead">
          Every agent writes to and reads from the same observation log.
          One drops a finding, the others pick it up &mdash; across providers,
          across sessions. No messaging layer. No glue code. Multi-agent
          coordination that just works.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div style={{ marginTop: '2.5rem' }}>
          <p className="da-video-hint">More advanced: watch 3 agents collaborate to build a pong game from scratch &mdash; skip to 2:00 to jump past the build-up.</p>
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
        <h2 className="da-section__heading">Built in Rust.</h2>
        <p className="da-section__subhead">
          A single binary. No runtime dependencies. Installs as a system service,
          starts on login, restarts on crash. The CLI gives you full control
          over the daemon, observations, browser, and connected devices.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <Terminal title="daemon8 --help">
          <pre className="da-terminal__pre">{`Runtime observation layer for AI coding agents

Usage: daemon8 [OPTIONS] [COMMAND]

Commands:
  serve        Start the daemon server
  status       Show daemon health and status
  tail         Stream observations in real-time
  query        Query stored observations
  connections  List active data source connections
  browser      Browser DevTools commands
  logs         Show log file location or tail logs
  config       Show or modify configuration
  completions  Generate shell completions
  install      Install daemon8 as a system service
  uninstall    Remove daemon8 system service
  setup        Interactive setup wizard
  channel      Real-time alert relay for Claude Code
  license      Show license status or activate
  help         Print this message or the help of the
               given subcommand(s)

Options:
      --config <CONFIG>
  -v, --verbose
  -h, --help             Print help`}</pre>
        </Terminal>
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
  'Send data from any language via HTTP',
  'Browser observation with auto-reconnect',
  'Android and Fire TV device observation',
  'Device and browser screenshots',
  'Unlimited concurrent agents',
  'Runs as a system service (auto-start, crash recovery)',
  'Updates for 1 year',
];

function PricingSection({ isMac }: { isMac: boolean }) {
  return (
    <section id="pricing" className="da-section">
      <ScrollReveal>
        <div className="da-pricing">
          <div className="da-price-card">
            <div className="da-price-card__name">Daemon8</div>
            <div className="da-price-card__trial-badge">Free 7-day trial</div>
            <div className="da-price-card__amount">
              <span className="da-price-card__dollar">$</span>
              <span className="da-price-card__value">49.99</span>
              <span className="da-price-card__period">/device/year</span>
            </div>
            <div className="da-price-card__note">
              Free 7-day trial. No credit card required.
              $49.99 per device per year after trial. License key activated
              locally. No cloud. No usage limits.
            </div>
            <ul className="da-price-card__features">
              {FEATURES.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {isMac ? (
              <a href="/login" className="da-price-card__cta">
                Start Free Trial
              </a>
            ) : (
              <div className="da-price-card__cta-wrap">
                <a href="/waitlist" className="da-price-card__cta">
                  Join the Mailing List
                </a>
                <p className="da-price-card__platform-hint">macOS only at launch. Linux coming soon.</p>
              </div>
            )}
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

/* ═══════════════════════════════════════════
   FAQ
   ═══════════════════════════════════════════ */

const FAQS = [
  {
    q: 'What AI tools does Daemon8 work with?',
    a: 'Claude Code, Cursor, Windsurf, and any editor that supports MCP (Model Context Protocol). The daemon runs as a local MCP server \u2014 if your tool speaks MCP, it connects. Claude Code also supports an experimental real-time push channel where errors and exceptions appear in your session automatically.',
  },
  {
    q: 'Do I need to change my application code?',
    a: 'Browser observation works with zero code changes. For backend visibility, add one HTTP call wherever you want to observe \u2014 same as adding a log statement. No SDK to install, no dependencies to manage.',
  },
  {
    q: 'What browsers are supported?',
    a: 'Any Chromium-based browser: Chrome, Edge, Brave, Arc. The daemon connects via Chrome DevTools Protocol and auto-discovers your browser on startup.',
  },
  {
    q: 'Is my data sent to the cloud?',
    a: 'No. The daemon runs locally, stores observations in a local SQLite database, and communicates with your AI tools over localhost. The only network call is license validation \u2014 no application data is transmitted.',
  },
  {
    q: 'What happens with multiple agents?',
    a: 'They share the same observation log. Each agent connects independently via MCP. Agents can write observations and read each other\u2019s \u2014 this is the foundation of provider-agnostic multi-agent coordination. Real-time push notifications are available experimentally for Claude Code.',
  },
  {
    q: 'What platforms are supported?',
    a: 'macOS at launch, both Apple Silicon and Intel. Linux support is coming soon.',
  },
  {
    q: 'How does the free trial work?',
    a: '7 days, fully functional, no credit card required. Sign in with Google or GitHub to start. No feature restrictions during the trial.',
  },
]

function FAQSection() {
  return (
    <section className="da-section da-section--centered" id="faq">
      <ScrollReveal>
        <h2 className="da-section__heading">FAQ</h2>
      </ScrollReveal>
      <div className="da-faq">
        {FAQS.map((faq, i) => (
          <ScrollReveal key={i} delay={i * 0.05}>
            <details className="da-faq__item">
              <summary className="da-faq__question">{faq.q}</summary>
              <p className="da-faq__answer">{faq.a}</p>
            </details>
          </ScrollReveal>
        ))}
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════
   13. FOOTER
   ═══════════════════════════════════════════ */

function Footer() {
  return (
    <footer className="da-footer">
      <div className="da-footer__links">
        <a href="https://github.com/havy-tech/daemon8" className="da-footer__link">GitHub</a>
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
