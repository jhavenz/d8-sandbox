import { createFileRoute } from '@tanstack/react-router';
import { DemoVideo } from '#/components/DemoVideo';
import { ScrollReveal } from '#/components/ScrollReveal';
import ProofTerminalReveal from '#/components/ProofTerminalReveal';
import CopyButton from '#/components/CopyButton';
import { seo } from '#/lib/seo';
import { jsonLd, webApplicationSchema, faqPageSchema } from '#/lib/structured-data';

// Wave 6: 5-section restructure (Hero → QuickStart → WhatAgentsDo → ProFeatures → Close).
// R1: status pill wired (MOTION M1). R2: demo video promoted. R3: Watch Demo CTA.
// R4: section labels. R5: emphasis line. R7-R10: full restructure with SCRIBE Phase A copy.
// R11: /start route fixed separately (daemon8 setup replaces daemon8 mcp-config).
//
// CANVAS class contracts: da-quickstart__* (C8), da-pricing--dual (C5),
// da-section__subsep hr (C3), da-connections__row--active-control (C9).
// S6 terminal: mixed-source stream (app telemetry + agent coordination).
// New proof line modifiers: --agent-claude, --agent-cursor, --app-error, --app-log.

export const Route = createFileRoute('/')({
  head: () => {
    const base = seo({
      title: 'Daemon8 \u2014 Runtime visibility for AI coding agents',
      description:
        'Give your AI coding agents structured access to your running application. Logs, exceptions, and custom events \u2014 captured locally, queried on demand. Free. No account required.',
      path: '/',
    });
    return {
      ...base,
      meta: [
        ...base.meta,
        jsonLd(webApplicationSchema()),
        jsonLd(faqPageSchema(FAQS)),
      ],
    };
  },
  component: Daemon8Page,
});

function Daemon8Page() {
  return (
    <>
      <Hero />
      <QuickStart />
      <WhatAgentsDo />
      <ProFeatures />
      <Close />
      <Footer />
    </>
  );
}

// ─── Section 1: Hero ──────────────────────────────────────────────────────────
// R1: status pill (MOTION M1 ripple on .da-status-pill__dot).
// R3: second CTA 'Watch Demo' scrolls to #proof (WhatAgentsDo section).
// S4: updated headline and sub-copy (HERALD approved).

function Hero() {
  return (
    <section className="da-hero">
      <div className="da-hero__content">
        <ScrollReveal>
          <div className="da-hero__logo">
            <img src="/wordmark-dark.png" alt="Daemon8" className="da-hero__wordmark" />
          </div>
        </ScrollReveal>

        {/* R1: status pill — illustrative daemon status, MOTION M1 ripple class on dot */}
        <ScrollReveal delay={0.05}>
          <div className="da-status-pill">
            <span className="da-status-pill__dot" />
            <span className="da-status-pill__label">DAEMON RUNNING</span>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.1}>
          <h1 className="da-hero__headline">
            Your AI agents, one shared stream.
          </h1>
        </ScrollReveal>

        <ScrollReveal delay={0.22}>
          <p className="da-hero__sub">
            Daemon8 runs locally and connects every AI agent to the same
            observation stream. Claude Code, Cursor, Opencode, etc. can all
            participate and respond using MCP. Agents can then post findings,
            pick up each other&apos;s context, and coordinate in real time,
            based on a rich and constant stream of peer messaging, browser,
            ADB, Vega OS, or application logs coming in. Try it today. No
            account required.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.32}>
          <div className="da-hero__actions">
            <a href="/start" className="da-btn da-btn--primary">
              Download Free
            </a>
            <a href="#proof" className="da-btn da-btn--secondary">
              Watch Demo
            </a>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

// ─── Section 2: Quick Start ───────────────────────────────────────────────────
// R9: two-step install flow with copy buttons.
// S5: 'Two commands. Running in 60 seconds.' CLI commands verified (ORACLE).
// CANVAS C8: da-quickstart__* classes. Two steps: Install + daemon8 setup.

const QUICK_START_STEPS = [
  {
    num: '01',
    label: 'Install',
    command: 'curl -fsSL https://daemon8.ai/install | sh',
    caption: 'Downloads the daemon and starts it as a system service.',
  },
  {
    num: '02',
    label: 'Connect your AI tools',
    command: 'daemon8 setup',
    caption: 'Writes MCP configs for Claude Code, Cursor, and Windsurf.',
  },
];

function QuickStart() {
  return (
    <section className="da-section da-section--quickstart">
      <p className="da-section__label">QUICK START</p>

      <div className="da-quickstart">
        <p className="da-quickstart__intro">Two commands. Running in 60 seconds.</p>

        <div className="da-quickstart__steps">
          {QUICK_START_STEPS.map((step) => (
            <ScrollReveal key={step.num}>
              <div className="da-quickstart__step">
                <div className="da-quickstart__step-num">{step.num}</div>
                <div className="da-quickstart__step-label">{step.label}</div>
                <div className="da-quickstart__panel">
                  <div className="da-quickstart__cmd-row">
                    <code className="da-quickstart__cmd">{step.command}</code>
                    <CopyButton text={step.command} className="da-quickstart__copy" />
                  </div>
                </div>
                <p className="da-quickstart__caption">{step.caption}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>

        <p className="da-quickstart__anchor">Free. No account. No credit card.</p>
      </div>
    </section>
  );
}

// ─── Section 3: What Agents Can Do ───────────────────────────────────────────
// R7: replaces ProofSection. R10: 'Your application' row absorbed here.
// S6: mixed-source proof terminal (app telemetry + agent coordination). CANVAS C3: subsep hr.
// Proof line variant field drives CSS color: agent-claude (blue), agent-cursor (purple),
// app-error (warn), app-log (muted). CANVAS needs 4 new .da-proof-line--{variant} rules.

// S6: originType drives CSS color class. data-origin on each line element lets CANVAS
// differentiate agent:claude (blue) from agent:cursor (purple) via attribute selectors
// without complicating the struct. Three originType values (HERALD spec):
//   'app-error' → var(--da-warn)   'app' → var(--da-muted)   'agent' → per data-origin
const PROOF_LINES: Array<{
  origin: string;
  originType: 'app-error' | 'app' | 'agent';
  message: string;
}> = [
  // S6 content locked (SCRIBE S6 final, HERALD-approved). Mixed stream: app events + agent coordination.
  { origin: 'app:checkout',  originType: 'app-error', message: 'POST /api/cart failed \u2014 500 Internal Server Error' },
  { origin: 'agent:claude',  originType: 'agent',     message: 'investigating cart failure \u2014 reading server logs' },
  { origin: 'app:server',    originType: 'app',       message: 'Stripe SDK: API key missing in test environment' },
  { origin: 'agent:claude',  originType: 'agent',     message: 'root cause: STRIPE_TEST_KEY not set in .env' },
  { origin: 'agent:cursor',  originType: 'agent',     message: 'picked up context from agent:claude' },
  { origin: 'agent:cursor',  originType: 'agent',     message: '.env updated, server restarted' },
  { origin: 'app:checkout',  originType: 'app',       message: 'POST /api/cart succeeded \u2014 200 (140ms)' },
];

function WhatAgentsDo() {
  return (
    <section id="proof" className="da-section da-section--agents">
      <p className="da-section__label">WHAT AGENTS CAN DO</p>

      <ScrollReveal>
        <h2 className="da-section__heading">What your agents can do.</h2>
      </ScrollReveal>

      <ScrollReveal delay={0.05}>
        <p className="da-section__body">
          Claude Code, Cursor, and Windsurf all connect to the same daemon.
          An agent working in one tool picks up context posted by an agent in
          another. No handoff docs, no copy-pasting. The stream is the
          coordination layer.
        </p>
      </ScrollReveal>

      <ProofTerminalReveal>
        <div className="da-proof-terminal">
          <div className="da-proof-terminal__chrome">
            <span className="da-proof-terminal__title">observation stream</span>
          </div>
          <div className="da-proof-terminal__body">
            {PROOF_LINES.map((line, i) => (
              // data-origin lets CANVAS use [data-origin="agent:claude"] / [data-origin="agent:cursor"]
              // attribute selectors to differentiate agent colors without expanding originType variants.
              <div
                key={i}
                className={`da-proof-line da-proof-line--${line.originType}`}
                data-origin={line.origin}
              >
                <span className="da-proof-line__origin">{line.origin}</span>
                <span className="da-proof-line__arrow" aria-hidden="true">&rarr;</span>
                <span className="da-proof-line__message">{line.message}</span>
              </div>
            ))}
          </div>
        </div>
      </ProofTerminalReveal>

      {/* R5: emphasis line — own ScrollReveal, outside ProofTerminalReveal */}
      <ScrollReveal delay={0.1}>
        <p className="da-proof__emphasis">
          No copy-pasting errors. No describing what you see. Agents see exactly what you see.
        </p>
      </ScrollReveal>

      {/* CANVAS C3: subsep hr between terminal and demo video */}
      <hr className="da-section__subsep" />

      {/* R10: 'Your application' row absorbed from dissolved ConnectionsSection */}
      <ScrollReveal>
        <div className="da-connections__row da-connections__row--app">
          <div className="da-connections__row-accent" />
          <div className="da-connections__row-body">
            <span className="da-connections__row-label">Your application</span>
            <span className="da-connections__row-desc">
              Any language, any framework. One HTTP POST to localhost:9077 sends
              telemetry to every connected agent.
            </span>
          </div>
        </div>
      </ScrollReveal>

      {/* R2: Pong demo promoted — no <details> wrapper */}
      <ScrollReveal delay={0.1}>
        <div className="da-proof__demo">
          <DemoVideo
            title="Three agents build Pong in the browser"
            description="VIDEO: Three coding agents collaborate through Daemon8 to build a browser-based Pong game from scratch. The demo shows live coordination across agent sessions, shared observations, and the game taking shape in real time."
            src="/vids/daemon8-pong-demo"
            poster="/poster.svg"
          />
        </div>
      </ScrollReveal>
    </section>
  );
}

// ─── Section 4: Pro Features ──────────────────────────────────────────────────
// R10: Browser and Devices rows moved here from dissolved ConnectionsSection.
// S8: Pro section copy. CANVAS C9: da-connections__row--active-control accent (purple).
// Lead: 'Free gives your agents ears. Pro gives them eyes and hands.' (HERALD-approved).

const PRO_ROWS: Array<{
  modifier: string;
  label: string;
  description: string;
}> = [
  {
    modifier: 'browser',
    label: 'Browser observation',
    description: 'Console logs, network requests, and JavaScript exceptions via Chrome DevTools Protocol. No code changes, no extension.',
  },
  {
    modifier: 'devices',
    label: 'Device observation',
    description: 'Android, Fire TV, and Vega OS device logs via ADB. Same stream as the browser.',
  },
  {
    modifier: 'active-control',
    label: 'Active control',
    description: 'Run JavaScript, capture screenshots, and inject CSS \u2014 from your agent.',
  },
];

function ProFeatures() {
  return (
    <section className="da-section da-section--pro">
      <p className="da-section__label">PRO</p>

      <ScrollReveal>
        <p className="da-section__lead">
          Free gives your agents ears. Pro gives them eyes and hands.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.05}>
        <div className="da-connections">
          <div className="da-connections__rows">
            {PRO_ROWS.map((row, i) => (
              <div key={i} className={`da-connections__row da-connections__row--${row.modifier}`}>
                <div className="da-connections__row-accent" />
                <div className="da-connections__row-body">
                  <span className="da-connections__row-label">{row.label}</span>
                  <span className="da-connections__row-desc">{row.description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <a href="/login" className="da-btn da-btn--primary da-pro__cta">
          Get Pro &mdash; $100/year
        </a>
      </ScrollReveal>
    </section>
  );
}

// ─── FAQ ──────────────────────────────────────────────────────────────────────
// S10: 5 items — platform FAQ (Q5) added per HERALD Wave 6 ruling.

const FAQS = [
  {
    q: 'Do I need an account to use Daemon8?',
    a: 'No. The Free tier requires no account and no license key. Install Daemon8 with two commands \u2014 it starts as a system service automatically. Your agents can connect immediately. An account is only needed if you want Pro.',
  },
  {
    q: 'What\u2019s the difference between Free and Pro?',
    a: 'Free gives your agents structured access to everything your application reports \u2014 logs, exceptions, and custom events \u2014 via one HTTP call to port 9077. No account, no license, works immediately. Pro gives your agents direct access to your running browser via Chrome DevTools Protocol (no code changes, no extension) and Android devices via ADB. Pro also unlocks debug_act and debug_connect in the MCP tool surface.',
  },
  {
    q: 'Does it work with my AI coding tool?',
    a: 'Daemon8 works with any tool that supports MCP \u2014 Claude Code, Cursor, Windsurf, and others. Add the MCP config once and every connected agent shares the same observation stream simultaneously.',
  },
  {
    q: 'Does it send any data to the cloud?',
    a: 'No. Daemon8 runs entirely on your machine and stores observations in a local SQLite database. Nothing is transmitted to any remote server. License validation for Pro is a periodic signature check against our servers. Your observation data never leaves your machine.',
  },
  {
    q: 'What platforms does Daemon8 run on?',
    a: 'macOS (Apple Silicon and Intel) and Linux (x86_64 and ARM64) are supported at launch. Windows support is in progress.',
  },
];

// ─── Section 5: Close ─────────────────────────────────────────────────────────
// CANVAS C5: .da-pricing--dual (Free + Pro side-by-side, stacked on mobile).
// Free card CTA → /start. Pro card CTA → /login.
// CANVAS C10: da-section--close is now da-bg (corrects Wave 5 surface-2 assignment).

function Close() {
  return (
    <section id="pricing" className="da-section da-section--close">
      <ScrollReveal>
        <div className="da-pricing da-pricing--dual">

          {/* Free card */}
          <div className="da-price-card da-price-card--free">
            <div className="da-price-card__name">Free</div>
            <div className="da-price-card__amount da-price-card__amount--free">
              $0
            </div>
            <div className="da-price-card__note">
              No account required. Works immediately.
            </div>
            <ul className="da-price-card__features">
              <li>Claude Code, Cursor, and Windsurf all connect</li>
              <li>App telemetry via one HTTP POST to localhost:9077 &mdash; any language</li>
              <li>Agent-to-agent coordination through shared stream</li>
              <li>Local SQLite storage &mdash; no data leaves your machine</li>
            </ul>
            <a href="/start" className="da-price-card__cta da-price-card__cta--free">
              Download Free
            </a>
          </div>

          {/* Pro card */}
          <div className="da-price-card da-price-card--pro">
            <div className="da-price-card__name">Pro</div>
            <div className="da-price-card__amount">
              <span className="da-price-card__dollar">$</span>
              <span className="da-price-card__value">100</span>
              <span className="da-price-card__period">/year</span>
            </div>
            <div className="da-price-card__note">
              Unlimited devices. Everything in Free, plus your agents get direct access to your browser and Android devices.
            </div>
            <ul className="da-price-card__features">
              <li>Everything in Free</li>
              <li>Browser observation via Chrome DevTools Protocol &mdash; no code changes required</li>
              <li>Android and Fire TV device observation via ADB</li>
              <li>Run JavaScript, take screenshots, and inject CSS from your agent</li>
              <li>Unlocks debug_act and debug_connect in the MCP tool surface</li>
            </ul>
            <a href="/login" className="da-price-card__cta">
              Get Pro
            </a>
          </div>

        </div>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div className="da-faq-inline">
          {FAQS.map((faq, i) => (
            <div key={i} className="da-faq-inline__item">
              <div className="da-faq-inline__q">{faq.q}</div>
              <p className="da-faq-inline__a">{faq.a}</p>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="da-footer">
      <div className="da-footer__links">
        <a href="https://github.com/havy-tech/daemon8" className="da-footer__link">
          GitHub
        </a>
        <a href="mailto:mail@havy.tech" className="da-footer__link">
          Support
        </a>
        <a href="https://havy.tech/contact" className="da-footer__link">
          Contact
        </a>
        <a href="/privacy" className="da-footer__link">
          Privacy
        </a>
        <a href="/terms" className="da-footer__link">
          Terms
        </a>
      </div>
      <div className="da-footer__copyright">
        &copy; 2026{' '}
        <a href="https://havy.tech" className="da-footer__company">
          Havy.tech LLC
        </a>
      </div>
    </footer>
  );
}
