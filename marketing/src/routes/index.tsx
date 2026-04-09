import { useRef, useEffect } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Daemon8Icon } from '#/components/Daemon8Logo';
import { DemoVideo } from '#/components/DemoVideo';
import { GradientDivider } from '#/components/GradientDivider';
import { ScrollReveal } from '#/components/ScrollReveal';
import { EventStreamVisualization } from '#/components/EventStreamVisualization';
import { gsap } from '#/lib/gsap';
import { seo } from '#/lib/seo';
import { usePlatform } from '#/lib/platform';
import { jsonLd, webApplicationSchema, faqPageSchema } from '#/lib/structured-data';
import '#/styles/hero-stream.css';

export const Route = createFileRoute('/')({
  head: () => {
    const base = seo({
      title: 'Daemon8 -- Runtime observation for AI agents',
      description:
        'A local daemon that captures browser console, network traffic, exceptions, and application logs -- then makes them available to every connected AI coding agent. Built in Rust.',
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
  const { isMac } = usePlatform();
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

/* ── Lemniscate animation ───────────────────────────────────────────────────
   Horizontal infinity symbol (lemniscate of Bernoulli) as a looping energy
   path. Particles flow continuously around the figure-8.

   Left lobe  = Observe (blue  #2f81f7) -- runtime data flowing in
   Right lobe = Respond (green #3fb950) -- commands flowing out
   Crossing point = Daemon8, the meeting place, marked by a pulsing node.

   The shape is the "OBSERVE ∞ RESPOND" tagline made kinetic.
   ─────────────────────────────────────────────────────────────────────── */

function HeroStream() {
  const bodyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = bodyRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const COUNT = window.innerWidth <= 768 ? 12 : 24;
    const BASE_SPEED = 0.009;

    let width = 0;
    let height = 0;
    let cx = 0;
    let cy = 0;
    let a = 0;

    // Lemniscate of Bernoulli parametric form.
    // t in [0, 2pi] traces the full figure-8 once.
    // Left lobe (pos.x < cx):  t in (pi/2, 3pi/2)  -- Observe
    // Right lobe (pos.x > cx): t in [0, pi/2) u (3pi/2, 2pi] -- Respond
    function lem(t: number): { x: number; y: number } {
      const s2 = Math.sin(t) ** 2;
      return {
        x: cx + (a * Math.cos(t)) / (1 + s2),
        y: cy + (a * Math.sin(t) * Math.cos(t)) / (1 + s2),
      };
    }

    // Interpolate blue (left/Observe) -> green (right/Respond) by x position.
    // Blue: rgb(47, 129, 247)   Green: rgb(63, 185, 80)
    function lobeColor(px: number, opacity: number): string {
      const norm = Math.max(-1, Math.min(1, (px - cx) / a));
      const blend = (norm + 1) / 2;
      const r = Math.round(47 + (63 - 47) * blend);
      const g = Math.round(129 + (185 - 129) * blend);
      const b = Math.round(247 + (80 - 247) * blend);
      return `rgba(${r},${g},${b},${opacity})`;
    }

    const PATH_N = 600;
    const pathPts: Array<{ x: number; y: number }> = new Array(PATH_N + 1)
      .fill(null)
      .map(() => ({ x: 0, y: 0 }));

    function recomputePath() {
      for (let i = 0; i <= PATH_N; i++) {
        const p = lem((i / PATH_N) * Math.PI * 2);
        pathPts[i].x = p.x;
        pathPts[i].y = p.y;
      }
    }

    function resize() {
      if (!wrap || !canvas || !ctx) return;
      width = wrap.clientWidth;
      height = wrap.clientHeight;
      const currentDpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * currentDpr);
      canvas.height = Math.floor(height * currentDpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);

      if (width <= 640) {
        cx = width * 0.5;
        cy = height * 0.5;
        a = Math.min(width * 0.38, height * 0.8);
      } else {
        cx = width * 0.75;
        cy = height * 0.5;
        a = Math.min(width * 0.22, height * 0.45);
      }
      recomputePath();
    }

    resize();

    interface Particle {
      t: number;
      speed: number;
      radius: number;
      glowR: number;
    }

    const particles: Particle[] = Array.from({ length: COUNT }, (_, i) => ({
      t: (i / COUNT) * Math.PI * 2,
      speed: BASE_SPEED * (0.8 + Math.random() * 0.4),
      radius: 1.4 + Math.random() * 2.0,
      glowR: 7 + Math.random() * 11,
    }));

    let pulse = 0;

    const tick = (_time: number, deltaTime: number) => {
      const dt = Math.min(deltaTime / 16.667, 3);
      pulse += 0.018 * dt;

      ctx.clearRect(0, 0, width, height);

      // Faint base path
      ctx.beginPath();
      for (let i = 0; i <= PATH_N; i++) {
        const { x, y } = pathPts[i];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(120, 155, 230, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Lobe labels -- drawn before particles so particles render on top
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 11px Inconsolata, monospace';
      ctx.fillStyle = 'rgba(47, 129, 247, 0.45)';
      ctx.fillText('OBSERVE', cx - a * 0.52, cy);
      ctx.fillStyle = 'rgba(63, 185, 80, 0.45)';
      ctx.fillText('RESPOND', cx + a * 0.52, cy);

      // Center crossing node -- Daemon8, where the loops meet
      const pA = 0.2 + Math.sin(pulse) * 0.1;
      const pR = 20 + Math.sin(pulse * 0.7) * 6;
      const nodeGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, pR);
      nodeGrad.addColorStop(0, `rgba(180, 215, 255, ${pA})`);
      nodeGrad.addColorStop(0.45, `rgba(140, 185, 255, ${pA * 0.45})`);
      nodeGrad.addColorStop(1, 'rgba(100, 150, 255, 0)');
      ctx.fillStyle = nodeGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, pR, 0, Math.PI * 2);
      ctx.fill();

      // Particles: glow + bright core, colored by lobe
      for (const p of particles) {
        p.t = (p.t + p.speed * dt) % (Math.PI * 2);
        const pos = lem(p.t);

        const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, p.glowR);
        glow.addColorStop(0, lobeColor(pos.x, 0.22));
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, p.glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = lobeColor(pos.x, 0.88);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    gsap.ticker.add(tick);

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={bodyRef} className="da-hero-lemni" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}

function Hero({ isMac }: { isMac: boolean }) {
  return (
    <section className="da-hero">
      {/* --- DESKTOP HERO CONTENT --- */}
      <div className="da-hero__content da-only-desktop">
        <HeroStream />
        <div className="da-hero__content-inner">
          <ScrollReveal delay={0.05}>
            <div className="da-hero__logo">
              <Daemon8Icon size={64} />
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <h1 className="da-hero__headline">
              HQ, For Agents.
            </h1>
          </ScrollReveal>

          <ScrollReveal delay={0.22}>
            <p className="da-hero__sub">
              Your agents are blind to what their code does while it runs.
              Daemon8 closes the loop &mdash; observe everything any of your
              applications send it, then respond with any agent: run
              JavaScript, capture screenshots, or message other observing
              agents &mdash; even message them directly. Like mycelium
              connects the wood wide web, Daemon8 creates a local agentic
              web via MCP and a local endpoint for any app to contribute to.
              Provider-agnostic, local-first, and built in Rust. We&rsquo;re
              just scratching the surface.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={0.32}>
            <div className="da-hero__actions">
              {isMac ? (
                <a href="/login" className="da-btn da-btn--primary">
                  Get Started
                </a>
              ) : (
                <div className="da-hero__cta-wrap">
                  <a href="/waitlist" className="da-btn da-btn--primary">
                    Join the Mailing List
                  </a>
                  <p className="da-hero__platform-hint">
                    macOS only at launch. We&rsquo;ll notify you when your
                    platform is supported.
                  </p>
                </div>
              )}
            </div>
            <p className="da-hero__cta-tagline"><em>The time to build is now.</em></p>
          </ScrollReveal>
        </div>
      </div>

      {/* --- MOBILE HERO CONTENT --- */}
      <div className="da-hero__content da-only-mobile">
        <HeroStream />
        <div className="da-hero__content-inner">
          <ScrollReveal delay={0.05}>
            <div className="da-hero__logo">
              <Daemon8Icon size={64} />
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <h1 className="da-hero__headline">
              HQ, For Agents.
            </h1>
          </ScrollReveal>

          <ScrollReveal delay={0.22}>
            <p className="da-hero__sub">
              Your agents are blind to what their code does while it runs.
              Daemon8 closes the loop &mdash; observe everything any of your
              applications send it, then respond with any agent: run
              JavaScript, capture screenshots, or message other observing
              agents &mdash; even message them directly.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={0.32}>
            <div className="da-hero__actions">
              {isMac ? (
                <a href="/login" className="da-btn da-btn--primary">
                  Get Started
                </a>
              ) : (
                <div className="da-hero__cta-wrap">
                  <a href="/waitlist" className="da-btn da-btn--primary">
                    Join the Mailing List
                  </a>
                </div>
              )}
            </div>
            {/* Tagline moved directly under the button/wrap for mobile */}
            <p className="da-hero__cta-tagline"><em>The time to build is now.</em></p>
            
            {!isMac && (
              <p className="da-hero__platform-hint">
                macOS only at launch. We&rsquo;ll notify you when your
                platform is supported.
              </p>
            )}
          </ScrollReveal>
        </div>
      </div>

      <ScrollReveal delay={0.2} className="da-hero__video-col">
        <div className="da-hero__video">
          <p className="da-video-hint">
            <span className="da-video-hint__label">Recursive Power</span>
            Watch an agent deploy Daemon8 to production, while using Daemon8
            to observe its own progress.
          </p>
          <DemoVideo
            title="Daemon8: The Self-Deploy Demo"
            description="VIDEO: A meta-demonstration where an AI agent uses Daemon8's runtime observation capabilities to deploy the very same Daemon8 platform to production. The video shows the agent interpreting logs, fixing environment mismatches, and verifying the live site in real-time."
            src="/vids/daemon8-self-deploy"
            poster="/poster.svg"
          />
        </div>
      </ScrollReveal>
    </section>
  );
}

function HexDivider() {
  return (
    <div className="da-hex-divider">
      <div className="da-hex-divider__line" />
      <div className="da-hex-divider__icon" />
      <div className="da-hex-divider__line" />
    </div>
  );
}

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

function ObserveRespondSection() {
  return (
    <section className="da-section da-section--centered">
      <ScrollReveal>
        <p className="da-section__lead">
          There&rsquo;s nowhere for agents to look while your code runs.
          Daemon8 changes that.
        </p>
        <h2 className="da-section__heading">Observe. Respond.</h2>
        <p className="da-section__subhead">
          Console output, network traffic, exceptions, and anything
          contextually useful &mdash; captured into one place that every
          agent can query, regardless of provider. Agents don&rsquo;t just
          read. They respond &mdash; run JavaScript, capture screenshots,
          inject CSS, inspect the DOM. No browser extension. No per-tool
          setup.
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

function MultiAgentSection() {
  return (
    <section className="da-section da-section--centered">
      <ScrollReveal>
        <p className="da-section__lead">
          What if every agent could see what every other agent just found?
        </p>
        <h2 className="da-section__heading">Agents talk to each other.</h2>
        <p className="da-section__subhead">
          Every agent writes to and reads from the same observation log.
          One drops a finding, the others pick it up &mdash; across
          providers, across sessions. No messaging layer. No glue code.
          Multi-agent coordination that just works.
        </p>
      </ScrollReveal>

      <ScrollReveal delay={0.1}>
        <div style={{ marginTop: '2.5rem' }}>
          <p className="da-video-hint">
            <span className="da-video-hint__label">Zero to Playable</span>
            Watch 3 agents collaborate to build Pong in the browser from
            scratch. Note: there&rsquo;s a buildup until the 2:00 mark,
            which is when the fun begins.
          </p>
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

function SpeedSection() {
  return (
    <section className="da-section da-section--centered">
      <ScrollReveal>
        <h2 className="da-section__heading">Built in Rust.</h2>
        <p className="da-section__subhead">
          A single binary. No runtime dependencies. Installs as a system
          service, starts on login, restarts on crash. The CLI gives you
          full control over the daemon, observations, browser, and
          connected devices.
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
              <span className="da-price-card__value">50</span>
              <span className="da-price-card__period">/device/year</span>
            </div>
            <div className="da-price-card__note">
              Free 7-day trial. No credit card required. $50 per device per
              year after trial. License key activated locally. No cloud. No
              usage limits.
            </div>
            <ul className="da-price-card__features">
              {FEATURES.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {isMac ? (
              <a href="/login" className="da-price-card__cta">
                Get Started
              </a>
            ) : (
              <div className="da-price-card__cta-wrap">
                <a href="/waitlist" className="da-price-card__cta">
                  Join the Mailing List
                </a>
                <p className="da-price-card__platform-hint">
                  macOS only at launch. Linux coming soon.
                </p>
              </div>
            )}
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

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
];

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
  );
}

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
