import { createFileRoute, redirect } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { useState } from 'react';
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
    if (!isMac) throw redirect({ to: '/waitlist' })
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
      <IntegrationSection />
      <HexDivider />
      <FAQSection />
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
          <p className="da-hero__slogan">Observe. Respond. Repeat &infin;</p>
        </ScrollReveal>

        <ScrollReveal delay={0.15}>
          <h1 className="da-hero__headline">
            Where Agents Converge &mdash;
          </h1>
          <p className="da-hero__aside">then React.</p>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          <p className="da-hero__sub">
            Daemon8 captures contextual output from your browser, applications,
            Android/Vega&nbsp;OS, and other agents into one unified stream.
            This then allows all other agents to observe and respond, as things
            are happening. Daemon8 is a recursive force multiplier for the
            AI-centric workflow, unlike anything we&rsquo;ve seen before.
            <br /><br />
            Built in Rust. Runs locally. Open to any MCP tool.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.3}>
          <div className="da-hero__actions">
            <a href="/login" className="da-btn da-btn--primary">
              Start Free Trial
            </a>
            <a href="#pricing" className="da-btn da-btn--ghost">
              View Pricing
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
        <p className="da-section__lead">There&rsquo;s nowhere for agents to look while your code runs. Daemon8 changes that.</p>
        <h2 className="da-section__heading">One log. Every agent.</h2>
        <p className="da-section__subhead">
          Daemon8 captures console output, network requests, exceptions, and
          anything contextually useful into a single observation store. Every connected
          agent &mdash; Claude Code, Cursor, Windsurf, or anything else &mdash;
          can query the same data. No per-tool setup. No vendor lock-in.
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
        <p className="da-section__lead">Logs in one place. Console errors in another. App exceptions somewhere else.</p>
        <h2 className="da-section__heading">Observe. Respond.</h2>
        <p className="da-section__subhead">
          Your agents query console output, network traffic, and exceptions
          while your app runs. They can also act &mdash; run JavaScript in the
          browser, capture screenshots, inject CSS, and inspect the DOM.
          Two-way access, no browser extension required.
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
              <li>Application telemetry via HTTP &mdash; one call from any language</li>
              <li>Checkpoint system &mdash; resume from any point in time</li>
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
        <p className="da-section__lead">Where do agents go to find what other agents discovered?</p>
        <h2 className="da-section__heading">Agents talk to each other.</h2>
        <p className="da-section__subhead">
          Every agent connected to the daemon writes to and reads from the same
          observation log. One agent drops a message, the others pick it up.
          No messaging infrastructure, no glue code, no provider dependency.
          The browser console becomes a shared channel between agents.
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
        <h2 className="da-section__heading">Built in Rust.</h2>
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
  'Send data from any language via HTTP',
  'Browser observation with auto-reconnect',
  'Android and Fire TV device observation',
  'Device and browser screenshots',
  'Unlimited concurrent agents',
  'Runs as a system service (auto-start, crash recovery)',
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
   11. INTEGRATION
   ═══════════════════════════════════════════ */

const CODE_SNIPPETS: Record<string, string> = {
  curl: `curl -X POST http://localhost:9077/ingest \\
  -H 'Content-Type: application/json' \\
  -d '{
    "app": "my-app",
    "kind": "exception",
    "severity": "error",
    "data": {
      "message": "Connection refused",
      "trace": "at db.connect():42"
    }
  }'`,
  JavaScript: `await fetch('http://localhost:9077/ingest', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    app: 'my-app',
    kind: 'exception',
    severity: 'error',
    data: {
      message: err.message,
      trace: err.stack
    }
  })
})`,
  PHP: `file_get_contents('http://localhost:9077/ingest', false,
  stream_context_create(['http' => [
    'method'  => 'POST',
    'header'  => 'Content-Type: application/json',
    'content' => json_encode([
      'app'      => 'my-app',
      'kind'     => 'exception',
      'severity' => 'error',
      'data'     => [
        'message' => $e->getMessage(),
        'trace'   => $e->getTraceAsString(),
      ],
    ]),
  ]])
);`,
  Python: `import requests, traceback

requests.post('http://localhost:9077/ingest', json={
    'app': 'my-app',
    'kind': 'exception',
    'severity': 'error',
    'data': {
        'message': str(e),
        'trace': traceback.format_exc()
    }
})`,
  Rust: `reqwest::Client::new()
    .post("http://localhost:9077/ingest")
    .json(&serde_json::json!({
        "app": "my-app",
        "kind": "exception",
        "severity": "error",
        "data": {
            "message": "Connection refused"
        }
    }))
    .send()
    .await?;`,
  'C#': `await new HttpClient().PostAsJsonAsync(
    "http://localhost:9077/ingest",
    new {
        app = "my-app",
        kind = "exception",
        severity = "error",
        data = new {
            message = ex.Message,
            trace = ex.StackTrace
        }
    }
);`,
}

const CODE_TABS = ['curl', 'JavaScript', 'PHP', 'Python', 'Rust', 'C#'] as const

function highlightCode(code: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  let key = 0
  const re = /(\/\/[^\n]*|#[^\n]*|'[^']*'|"[^"]*"|`[^`]*`|\b(?:await|async|new|const|let|var|import|from|return|function|true|false|null|fn|use|pub|struct|impl|mod|match|if|else|try|catch|throw|class|interface|void|string|number|bool|int|float|double)\b|\b\d+(?:\.\d+)?\b)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = re.exec(code)) !== null) {
    if (match.index > lastIndex) {
      parts.push(code.slice(lastIndex, match.index))
    }
    const token = match[0]
    let cls = ''
    if (token.startsWith('//') || token.startsWith('#')) cls = 'da-hl--comment'
    else if (token.startsWith("'") || token.startsWith('"') || token.startsWith('`')) cls = 'da-hl--string'
    else if (/^\d/.test(token)) cls = 'da-hl--number'
    else cls = 'da-hl--keyword'
    parts.push(<span key={key++} className={cls}>{token}</span>)
    lastIndex = re.lastIndex
  }
  if (lastIndex < code.length) {
    parts.push(code.slice(lastIndex))
  }
  return parts
}

function IntegrationSection() {
  const [activeTab, setActiveTab] = useState<string>('curl')

  return (
    <section className="da-section da-section--centered" id="integrate">
      <ScrollReveal>
        <p className="da-section__lead">Your code runs. Something happens. How does your agent find out?</p>
        <h2 className="da-section__heading">Your app talks back.</h2>
        <p className="da-section__subhead">
          Add one HTTP call anywhere in your code. Your agents can pick it
          up on their next observation check &mdash; exceptions, metrics,
          state snapshots, anything. No SDK. Any language.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div className="da-code-tabs">
          <div className="da-code-tabs__bar" role="tablist">
            {CODE_TABS.map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                className={`da-code-tabs__tab${activeTab === tab ? ' da-code-tabs__tab--active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <pre className="da-code-tabs__panel"><code>{highlightCode(CODE_SNIPPETS[activeTab])}</code></pre>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* ═══════════════════════════════════════════
   12. FAQ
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
