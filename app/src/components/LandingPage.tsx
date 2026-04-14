import { Link } from '@tanstack/react-router'
import { Wordmark } from './Wordmark'
import { Footer } from './Footer'
import { CopyButton } from './CopyButton'
import { ProofTerminal } from './ProofTerminal'
import { DemoVideo } from './DemoVideo'
import { ContactForm } from './ContactForm'
import {
  ChevronDown,
  ChevronUp,
  Mail,
  Layers,
  Zap,
  ShieldCheck,
  ScanSearch,
} from 'lucide-react'
import { useState } from 'react'
import { registerWithEmailFn } from '#/lib/server'

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[13px] tracking-[0.05em] text-d8-text-muted mb-4" style={{ fontWeight: 500 }}>
      {children}
    </p>
  )
}

function HeroSignupForm() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    setError('')
    try {
      const result = await registerWithEmailFn({ data: { email } })
      if (result.status === 'exists') {
        window.location.href = '/login'
        return
      }
      setSubmitted(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="mt-8 max-w-[440px] mx-auto border border-d8-primary/30 rounded-[8px] bg-d8-surface-1 p-5 text-center">
        <Mail size={24} className="text-d8-primary mx-auto mb-3" />
        <p className="text-[15px] text-d8-text mb-1" style={{ fontWeight: 500 }}>
          Check your inbox
        </p>
        <p className="text-[14px] text-d8-text-muted">
          We sent a verification link to{' '}
          <span className="text-d8-text">{email}</span>. Verify
          your email, then visit your dashboard for your install command.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-[440px] mx-auto px-4 sm:px-0">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full sm:flex-1 min-w-0 px-4 h-12 bg-d8-surface-2 border border-d8-border-bright rounded-[4px] text-d8-text text-[14px] placeholder:text-d8-text-muted/50 focus:outline-none focus:border-d8-primary transition-colors duration-200"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto px-6 h-12 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200 whitespace-nowrap disabled:opacity-50"
          style={{ fontWeight: 600 }}
        >
          {loading ? 'Creating...' : 'Get Started Free'}
        </button>
      </div>
      {error && <p className="mt-2 text-[13px] text-d8-error text-center">{error}</p>}
      <p className="mt-2 text-[12px] text-d8-text-muted/60 text-center">
        Free forever. No credit card required.
      </p>
    </form>
  )
}

const faqItems = [
  {
    q: 'Do I need an account to use Daemon8?',
    a: 'Yes. Create and verify your account. Once verified, visit your dashboard to get your install command. Signup is free and takes under a minute.',
  },
  {
    q: "What's the difference between Free and Pro?",
    a: 'Free includes application telemetry ingestion and multi-agent coordination. Pro adds browser commands via Chrome DevTools Protocol with active control tools (eval JS, screenshots, CSS injection).',
  },
  {
    q: 'Which AI tools are compatible?',
    a: 'Any tool that supports the Model Context Protocol (MCP): Claude Code, Cursor, Windsurf, Opencode, and others. Daemon8 writes MCP configs for supported tools automatically during setup.',
  },
  {
    q: 'Does Daemon8 send my data to the cloud?',
    a: 'Observation data (logs, network, console) stays local in SQLite — none of it leaves your machine. Daemon8 sends anonymous, non-personal data during license checks: OS type, daemon version, and last-seen timestamp. During setup you\'re offered an opt-in for extended anonymous telemetry (tool usage patterns, active sources) that helps improve the product. No personal data is collected in either case.',
  },
  {
    q: 'What platforms are supported?',
    a: 'macOS and Linux. Windows is supported (experimental) via a PowerShell installer.',
  },
  {
    q: 'Something went wrong. How do I diagnose it?',
    a: 'Run daemon8 doctor in your terminal. It checks that the daemon is running, the license is valid, the MCP server is reachable, and that your AI tool config is correct. Most setup issues are surfaced here.',
  },
]

function FAQ() {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <div className="space-y-0 border-t border-d8-border">
      {faqItems.map((item, i) => (
        <div key={i} className="border-b border-d8-border">
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full flex items-center justify-between py-4 text-left text-d8-text hover:text-d8-primary transition-colors duration-200"
          >
            <span className="text-[16px] pr-4">{item.q}</span>
            {open === i ? (
              <ChevronUp size={18} className="text-d8-text-muted shrink-0" />
            ) : (
              <ChevronDown size={18} className="text-d8-text-muted shrink-0" />
            )}
          </button>
          {open === i && (
            <p className="pb-4 text-[15px] text-d8-text-muted leading-relaxed">
              {item.a}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}

const VIDEO_TABS = [
  {
    id: 'intro',
    label: 'Introduction',
    src: '/vids/daemon8-audio-intro',
    poster: '/poster.svg',
    title: 'Daemon8 introduction',
    description: 'A narrated walkthrough of what Daemon8 does and how it fits into your agent workflow.',
    muted: false,
  },
  {
    id: 'pong',
    label: 'Multi-Agent Demo',
    src: '/vids/daemon8-pong-demo',
    poster: '/poster.svg',
    title: 'Three agents build Pong in the browser',
    description: 'No audio. Three agents coordinate through Daemon8 to build Pong in the browser. ~2 min of agent setup before the game takes shape — skip to 2:00 to see the result.',
    muted: true,
  },
] as const

function VideoTabs() {
  const [active, setActive] = useState<'intro' | 'pong'>('intro')
  const tab = VIDEO_TABS.find((t) => t.id === active)!

  return (
    <div className="mt-8">
      <div className="flex gap-1 mb-3 border-b border-d8-border">
        {VIDEO_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActive(t.id)}
            className={[
              'px-3 py-2 text-[13px] tracking-[0.03em] transition-colors duration-150',
              'border-b-2 -mb-px',
              active === t.id
                ? 'border-d8-primary text-d8-text'
                : 'border-transparent text-d8-text-muted hover:text-d8-text',
            ].join(' ')}
            style={{ fontWeight: active === t.id ? 500 : 400 }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <DemoVideo
        key={tab.id}
        src={tab.src}
        poster={tab.poster}
        title={tab.title}
        description={tab.description}
      />
    </div>
  )
}

export function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="px-4 pt-20 md:pt-28 pb-16 md:pb-24">
        <div className="mx-auto max-w-[720px]">
          <div className="text-center">
            <Wordmark size="lg" />
            <h1 className="mt-6 text-[28px] md:text-[48px] tracking-[-0.02em] text-d8-text">
              One log. All agents.
            </h1>
            <p className="mt-4 text-[15px] md:text-[17px] text-d8-text-muted leading-relaxed max-w-[520px] mx-auto">
              Daemon8 runs locally and provides a centralized
              stream of logging output, MCP-accessible and
              provider agnostic.
            </p>
            <p className="mt-3 text-[15px] md:text-[17px] text-d8-text leading-relaxed max-w-[520px] mx-auto">
              This fundamental shift unlocks powerful paradigms:
            </p>
          </div>

          <div className="mt-8 grid md:grid-cols-2 gap-2.5">
            {[
              {
                icon: <Layers size={16} />,
                title: 'Centralized convention',
                desc: 'Programming languages, frameworks, agents, browsers, and mobile emulators share ONE location for debugging and error output. Keep an eye out for our ever-growing list of supported software!',
              },
              {
                icon: <Zap size={16} />,
                title: 'Instant reactions',
                desc: 'Teams of agents can now converse and act on the rich context coming through the stream. Multi-agent software isn\'t necessary.',
              },
              {
                icon: <ScanSearch size={16} />,
                title: 'Context Lenses',
                desc: 'Query, filter, checkpoint, limit, and observe the stream so agents are only seeing the precise output they\'re interested in.',
              },
              {
                icon: <ShieldCheck size={16} />,
                title: 'Extreme Durability',
                desc: 'Daemon8 is written in Rust, making it extremely reliable under heavy loads -- give it everything you got!',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="px-4 py-3.5 rounded-[6px] border border-d8-border bg-d8-surface-1"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-d8-primary">{card.icon}</span>
                  <p className="text-[13px] text-d8-text" style={{ fontWeight: 500 }}>
                    {card.title}
                  </p>
                </div>
                <p className="text-[13px] text-d8-text-muted leading-relaxed">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <HeroSignupForm />
            <p className="mt-3 text-[13px] text-d8-text-muted text-center">
              Already have an account?{' '}
              <Link to="/login" className="text-d8-primary hover:opacity-80 transition-opacity">
                Sign in
              </Link>
            </p>
          </div>

          <p className="mt-5 text-[11px] text-d8-text-muted/40 leading-relaxed text-center max-w-[540px] mx-auto">
            <span className="text-d8-text-muted/50">*</span>{' '}
            <span className="font-mono text-[10px] text-d8-primary/60">observe</span>{' '}
            currently uses Claude&rsquo;s <a href="https://code.claude.com/docs/en/channels-reference" target="_blank" rel="noopener noreferrer" className="underline hover:text-d8-primary transition-colors">channel primitive</a> and is
            currently in research preview. Daemon8 ships a
            dedicated{' '}
            <span className="font-mono text-[10px] text-d8-text/40">daemon8-channel</span>{' '}
            MCP server for this feature.
          </p>
        </div>
      </section>

      {/* What Agents Can Do */}
      <section className="px-4 py-16 md:py-24 border-t border-d8-border relative">
        <div className="absolute inset-0 bg-d8-surface-1/30" />
        <div className="mx-auto max-w-[720px] relative z-10">
          <SectionLabel>WHAT AGENTS CAN DO</SectionLabel>
          <h2 className="text-[24px] md:text-[36px] tracking-[-0.02em] text-d8-text mb-4">
            What your agents can do.
          </h2>
          <p className="text-[16px] text-d8-text-muted leading-relaxed mb-8 max-w-[600px]">
            Claude Code, Cursor, and Windsurf all connect to the
            same daemon. An agent working in one tool picks up
            context posted by an agent in another. No handoff
            docs, no copy-pasting. The stream is the
            coordination layer.
          </p>
          <ProofTerminal />
          <p className="mt-6 text-[15px] text-d8-text" style={{ fontWeight: 500 }}>
            No copy-pasting errors.
            <br />
            No describing what you see.
            <br />
            All your agents already see it; orders of magnitude more efficiently at that.
          </p>
          <div className="mt-6 p-4 border border-d8-border rounded-[8px] bg-d8-surface-1">
            <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>
              YOUR APPLICATION
            </p>
            <p className="text-[15px] text-d8-text-muted">
              Any language, any framework.
              <br />
              One HTTP POST to{' '}
              <code className="font-mono text-d8-text text-[14px]">localhost:9077</code>{' '}
              sends telemetry to every connected agent.
            </p>
          </div>
          <VideoTabs />
        </div>
      </section>

      {/* Quick Start */}
      <section className="px-4 py-16 md:py-24 border-t border-d8-border">
        <div className="mx-auto max-w-[720px]">
          <SectionLabel>QUICK START</SectionLabel>
          <h2 className="text-[24px] md:text-[36px] tracking-[-0.02em] text-d8-text mb-2">
            Three steps. Running in two minutes.
          </h2>
          <div className="mt-8 space-y-4">
            <div>
              <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>
                STEP 01 &mdash; SIGN UP
              </p>
              <div className="border border-d8-border-bright rounded-[8px] bg-d8-surface-2 p-4">
                <p className="text-[14px] text-d8-text">
                  Enter your email and verify it. Then visit your dashboard for your install command.
                </p>
                <p className="text-[13px] text-d8-text-muted mt-2">
                  Your install URL includes a unique token that ties the daemon to your account.
                </p>
              </div>
            </div>
            <div>
              <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>
                STEP 02 &mdash; INSTALL
              </p>
              <div className="border border-d8-border-bright rounded-[8px] bg-d8-surface-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <code className="text-[14px] text-d8-text font-mono break-all">
                    curl -fsSL https://daemon8.ai/install/<span className="text-d8-primary">01JQVKR8...</span> | sh
                  </code>
                </div>
                <p className="text-[13px] text-d8-text-muted mt-2">
                  Downloads the daemon, verifies your email token, and starts it as a system service.
                </p>
              </div>
            </div>
            <div>
              <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>
                STEP 03 &mdash; CONNECT
              </p>
              <div className="border border-d8-border-bright rounded-[8px] bg-d8-surface-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <code className="text-[14px] text-d8-text font-mono break-all">daemon8 setup</code>
                  <CopyButton text="daemon8 setup" />
                </div>
                <p className="text-[13px] text-d8-text-muted mt-2">
                  Writes MCP configs for Claude Code, Cursor, Windsurf, and more. Run this again if you add a new AI tool later.
                </p>
              </div>
            </div>
          </div>
          <p className="mt-6 text-[15px] text-d8-text-muted">
            Free forever. No credit card.
          </p>
        </div>
      </section>

      {/* Pro Features */}
      <section className="px-4 py-16 md:py-24 border-t border-d8-border relative">
        <div className="absolute inset-0 bg-d8-surface-1/20" />
        <div className="mx-auto max-w-[720px] relative z-10">
          <SectionLabel>PRO</SectionLabel>
          <h2 className="text-[24px] md:text-[36px] tracking-[-0.02em] text-d8-text mb-8">
            Free gives your agents ears.
            <br />
            Pro gives them eyes and hands.
          </h2>
          <div className="space-y-4">
            {[
              {
                accent: 'var(--d8-primary)',
                title: 'Browser',
                desc: 'Console logs, network requests, and JavaScript exceptions via Chrome DevTools Protocol. No code changes, no extension.',
              },
              {
                accent: 'color-mix(in srgb, var(--d8-primary) 60%, white)',
                title: 'Devices',
                desc: 'Android, Fire TV, and Vega OS device logs via ADB. Same stream as the browser.',
              },
              {
                accent: 'var(--d8-primary)',
                title: 'Active Control',
                desc: 'Run JavaScript, capture screenshots, and inject CSS \u2014 from your agent.',
              },
            ].map((f) => (
              <div key={f.title} className="flex gap-4 p-4 border border-d8-border rounded-[8px] bg-d8-surface-1">
                <div className="w-1 shrink-0 rounded-full" style={{ backgroundColor: f.accent }} />
                <div>
                  <p className="text-[15px] text-d8-text mb-1" style={{ fontWeight: 500 }}>{f.title}</p>
                  <p className="text-[14px] text-d8-text-muted leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Link
              to="/dashboard"
              className="inline-flex px-6 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200"
              style={{ fontWeight: 600 }}
            >
              Get Pro &mdash; $100/year
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing + FAQ */}
      <section id="pricing" className="px-4 py-16 md:py-24 border-t border-d8-border">
        <div className="mx-auto max-w-[720px]">
          <SectionLabel>PRICING</SectionLabel>
          <div className="grid md:grid-cols-2 gap-4 mb-16">
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-6">
              <p className="text-[13px] text-d8-primary tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>FREE</p>
              <p className="text-[32px] text-d8-text font-serif tracking-[-0.02em]">$0</p>
              <p className="text-[14px] text-d8-text-muted mb-6">Free forever with email signup</p>
              <ul className="space-y-2 mb-6">
                {[
                  '6 MCP tools for reading and writing',
                  'Application telemetry via HTTP POST',
                  'Multi-agent coordination',
                  'Local SQLite storage',
                  'Automatic MCP config setup',
                  'macOS, Linux, and Windows (experimental)',
                ].map((f) => (
                  <li key={f} className="text-[14px] text-d8-text-muted flex items-start gap-2">
                    <span className="text-d8-primary mt-0.5">&#10003;</span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/start"
                className="block text-center px-4 py-2.5 border border-d8-primary text-d8-primary rounded-[4px] text-[14px] tracking-[0.02em] hover:bg-d8-primary/10 transition-colors duration-200"
                style={{ fontWeight: 600 }}
              >
                Sign Up Free
              </Link>
            </div>
            <div className="border border-d8-primary/40 rounded-[8px] bg-d8-surface-2 p-6">
              <p className="text-[13px] text-d8-primary tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>PRO</p>
              <p className="text-[32px] text-d8-text font-serif tracking-[-0.02em]">
                $100<span className="text-[16px] text-d8-text-muted">/year</span>
              </p>
              <p className="text-[14px] text-d8-text-muted mb-6">Unlimited devices</p>
              <ul className="space-y-2 mb-6">
                {[
                  'Everything in Free',
                  'Unlimited devices',
                  'Browser observation via CDP',
                  'Android & device observation via ADB',
                  'Active control: eval JS, screenshots, CSS',
                  'debug_act & debug_connect tools',
                ].map((f) => (
                  <li key={f} className="text-[14px] text-d8-text-muted flex items-start gap-2">
                    <span className="text-d8-primary mt-0.5">&#10003;</span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/dashboard"
                className="block text-center px-4 py-2.5 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200"
                style={{ fontWeight: 600 }}
              >
                Get Pro
              </Link>
            </div>
          </div>
          <FAQ />
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="px-4 py-16 md:py-24 border-t border-d8-border relative">
        <div className="absolute inset-0 bg-d8-surface-1/40" />
        <div className="mx-auto max-w-[560px] relative z-10">
          <SectionLabel>CONTACT</SectionLabel>
          <h2 className="text-[24px] md:text-[36px] tracking-[-0.02em] text-d8-text mb-3">
            Get in touch
          </h2>
          <p className="text-[15px] text-d8-text-muted mb-8 leading-relaxed">
            Have a question, found a bug, or want to request a feature?
            <br />
            We'd love to hear from you.
          </p>
          <div className="border border-d8-border rounded-[8px] bg-d8-surface-1/80 backdrop-blur-sm p-5 md:p-8">
            <ContactForm />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
