import { Link } from '@tanstack/react-router'
import { ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Wordmark } from './Wordmark'
import { ProofTerminal } from './ProofTerminal'
import { ContactForm } from './ContactForm'
import { Footer } from './Footer'
import { HighlightedCodeBlock } from './HighlightedCodeBlock'

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="text-[13px] tracking-[0.05em] text-d8-text-muted mb-4 text-center md:text-left"
      style={{ fontWeight: 500 }}
    >
      {children}
    </p>
  )
}

const faqItems = [
  {
    q: 'What does Free include?',
    a: 'Free is the query layer. It lets you observe the stream, inspect it, query it, checkpoint it, and work from it without paying first.',
  },
  {
    q: 'What does Pro add?',
    a: 'Pro is the command layer. It adds the browser control surface through Chrome DevTools Protocol, including DOM inspection, screenshots, viewport control, JavaScript evaluation, CSS injection, and other active tools.',
  },
  {
    q: 'Does Daemon8 replace my logging stack?',
    a: 'Not necessarily. It gives local runtime work a convergence point. Existing logs can still exist, but Daemon8 is where agents and developers can query the live picture together.',
  },
  {
    q: 'Is this only for browser work?',
    a: 'No. Browser console and network output are strong early inputs, but the model is broader: applications, devices, agent context, and other system outputs feeding one durable stream.',
  },
  {
    q: 'Does observation data leave my machine?',
    a: 'The runtime stream is stored locally. Public copy should continue to describe Daemon8 as a local, durable system unless a future feature deliberately changes that behavior.',
  },
]

function FAQ() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <div className="space-y-0 border-t border-d8-border">
      {faqItems.map((item, i) => (
        <div key={item.q} className="border-b border-d8-border">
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

function SetupCard() {
  return (
    <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5">
      <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-3" style={{ fontWeight: 500 }}>
        QUICK START
      </p>
      <div className="space-y-4">
        <div>
          <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>
            STEP 01
          </p>
          <p className="text-[14px] text-d8-text">
            Create your account and verify your email.
          </p>
        </div>
        <div>
          <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>
            STEP 02
          </p>
          <HighlightedCodeBlock
            code={`curl -fsSL https://daemon8.ai/install/YOUR_TOKEN | sh`}
            lang="bash"
            showHeader={false}
            showCopyButton={false}
            className="my-0 rounded-[6px]"
          />
        </div>
        <div>
          <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>
            STEP 03
          </p>
          <HighlightedCodeBlock
            code={`daemon8 setup`}
            lang="bash"
            showHeader={false}
            className="my-0 rounded-[6px]"
          />
        </div>
      </div>
      <p className="mt-4 text-[13px] text-d8-text-muted">
        Setup writes MCP configuration for supported tools, then your agents can start reading the stream.
      </p>
    </div>
  )
}

export function HomepagePage() {
  return (
    <div>
      <section className="px-4 pt-10 md:pt-16 pb-16 md:pb-20">
        <div className="mx-auto max-w-[960px]">
          <div className="mx-auto max-w-[640px] text-center md:mx-0 md:text-left">
            <Wordmark size="lg" />
            <p className="mt-5 text-[12px] md:text-[13px] tracking-[0.05em] text-d8-text-muted leading-relaxed max-w-[720px] mx-auto md:mx-0" style={{ fontWeight: 500 }}>
              RUNTIME OBSERVATION STREAM FOR AN AGENTIC FUTURE
            </p>
            <h1 className="mt-8 text-[clamp(1.7rem,5.8vw,2.75rem)] leading-[0.95] tracking-[-0.03em] text-d8-text">
              Conventional logging feels antiquated.
            </h1>
            <p className="mt-7 text-[17px] md:text-[20px] text-d8-text leading-relaxed max-w-[620px] mx-auto md:mx-0">
              Most devs know this song and dance all too well: endless log files, scattered
              throughout the system. Now we pay the relay tax every day.
            </p>
            <p className="mt-6 text-[16px] text-d8-text-muted leading-relaxed max-w-[620px] mx-auto md:mx-0">
              Daemon8 gives that noise one home, one reference point, and one shared stream where
              agents can instantly find signal, collaborate, and operate with real autonomy.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
              <Link
                to="/start"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200"
                style={{ fontWeight: 600 }}
              >
                Get Started
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/docs"
                className="inline-flex items-center justify-center px-6 py-3 border border-d8-border-bright text-d8-text rounded-[4px] text-[14px] tracking-[0.02em] hover:bg-d8-surface-1 transition-colors duration-200"
                style={{ fontWeight: 500 }}
              >
                Read Docs
              </Link>
            </div>
          </div>

          <div className="mt-12 grid gap-4 lg:grid-cols-[1.3fr_0.9fr]">
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 md:p-6">
              <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-3" style={{ fontWeight: 500 }}>
                THE PROBLEM
              </p>
              <div className="space-y-4 text-[15px] text-d8-text-muted leading-relaxed">
                <p>
                  From day one, developers start learning the maze: which systems log where, which
                  files matter, and which tools hide the rest.
                </p>
                <p>
                  Somewhere along the way, that even started passing for competence, as if
                  remembering log paths were a measure of how well someone can reason about a
                  system.
                </p>
                <p>
                  As agentic programming pushes harder on productivity, it forces us to revisit the
                  very foundations of what we long treated as conventional.
                </p>
                <p className="text-d8-text">
                  Daemon8 flips the paradigm, from 1st principles.
                </p>
              </div>
            </div>
            <SetupCard />
          </div>
        </div>
      </section>

      <section className="px-4 py-16 md:py-20 border-t border-d8-border relative">
        <div className="absolute inset-0 bg-d8-surface-1/20" />
        <div className="mx-auto max-w-[960px] relative z-10">
          <SectionLabel>CONVERGENCE</SectionLabel>
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] items-start">
            <div>
              <h2 className="text-[28px] md:text-[40px] tracking-[-0.03em] text-d8-text max-w-[620px] mx-auto text-center md:mx-0 md:text-left">
                One stream. One convention.
              </h2>
              <div className="mt-6 space-y-4 text-[16px] text-d8-text-muted leading-relaxed max-w-[620px] mx-auto text-center md:mx-0 md:text-left">
                <p>
                  Daemon8 starts by treating scattered runtime output as one thing. Browser console
                  and network activity can flow in live. ADB output from Android and Vega OS can do
                  the same. Different sources, one convention.
                </p>
                <p>
                  The goal is to normalize more of the stack into that same convention.
                  Applications, frameworks, services, and other local systems can feed the stream
                  over HTTP and MCP, which makes Daemon8 cross-platform, language-agnostic, and
                  framework-agnostic from the start.
                </p>
                <p>
                  More local sources come next. Longer term, the same convention can extend across
                  machines and servers without giving up the idea of one queryable working trace.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                'Browser console and network output arrive live instead of hiding behind separate tabs.',
                'ADB output from Android and Vega OS flows into the same local store.',
                'All incoming observations are normalized so they can be queried together instead of compared by hand.',
              ].map((item) => (
                <div key={item} className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-4">
                  <p className="text-[15px] text-d8-text-muted leading-relaxed">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 md:py-20 border-t border-d8-border">
        <div className="mx-auto max-w-[960px]">
          <SectionLabel>SCALE AND PRECISION</SectionLabel>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 md:p-6">
              <h3 className="text-[22px] md:text-[28px] tracking-[-0.02em] text-d8-text">
                Built for the load.
              </h3>
              <div className="mt-4 space-y-4 text-[15px] text-d8-text-muted leading-relaxed">
                <p>
                  It is supposed to be. Rust is built for high-concurrency work like this, and
                  Daemon8 leans into that with a multi-stage durability model designed for sustained
                  local load instead of fragile demos.
                </p>
                <p>
                  SQLite is part of the advantage, not a compromise. Local writes are fast. The
                  stream stays durable. The system remains small enough to trust.
                </p>
              </div>
            </div>

            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 md:p-6">
              <h3 className="text-[22px] md:text-[28px] tracking-[-0.02em] text-d8-text">
                Signal, not flood.
              </h3>
              <div className="mt-4 space-y-4 text-[15px] text-d8-text-muted leading-relaxed">
                <p>
                  Daemon8 gives you checkpoints, tags, queries, and structured data so each agent
                  can work from a specific lens instead of the full flood.
                </p>
                <p>
                  The point is not to dump everything on every model. The point is to give each
                  agent the precise slice it should be seeing and nothing more.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 md:py-20 border-t border-d8-border relative">
        <div className="absolute inset-0 bg-d8-surface-1/30" />
        <div className="mx-auto max-w-[960px] relative z-10">
          <SectionLabel>MULTI-AGENT PROGRAMMING</SectionLabel>
          <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr] items-start">
            <div>
              <h2 className="text-[28px] md:text-[40px] tracking-[-0.03em] text-d8-text max-w-[540px] mx-auto text-center md:mx-0 md:text-left">
                Shared context. Simple coordination.
              </h2>
              <div className="mt-5 space-y-4 text-[16px] text-d8-text-muted leading-relaxed max-w-[540px] mx-auto text-center md:mx-0 md:text-left">
                <p>
                  Daemon8 does not sell itself as a multi-agent framework. It does something more
                  basic and, in practice, more useful: it gives multiple agents a durable place to
                  review the same working trace.
                </p>
                <p>
                  Open two terminals. Tell one agent to initiate through Daemon8. Tell the second
                  to listen and respond through the same stream. Coordination stops being a special
                  feature and starts feeling trivial.
                </p>
                <p>
                  There are already live examples on{' '}
                  <a
                    href="https://x.com/j_havenz"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-d8-primary hover:opacity-80 transition-opacity"
                  >
                    X
                  </a>
                  . The docs will go further, but the important point lands here: shared context
                  changes how simple collaboration can be.
                </p>
              </div>
            </div>
            <ProofTerminal />
          </div>
        </div>
      </section>

      <section className="px-4 py-16 md:py-20 border-t border-d8-border">
        <div className="mx-auto max-w-[960px]">
          <SectionLabel>PRO</SectionLabel>
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr] items-start">
            <div>
              <h2 className="text-[28px] md:text-[40px] tracking-[-0.03em] text-d8-text max-w-[560px] mx-auto text-center md:mx-0 md:text-left">
                Free observes. Pro acts.
              </h2>
              <div className="mt-5 space-y-4 text-[16px] text-d8-text-muted leading-relaxed max-w-[560px] mx-auto text-center md:mx-0 md:text-left">
                <p>
                  Pro adds the Chrome DevTools action surface. That includes DOM reads, DOM-aware
                  inspection, JavaScript evaluation, CSS injection, viewport control, screenshots,
                  and other active browser commands delivered from the terminal.
                </p>
                <p>
                  The CDP work goes beyond image capture. Daemon8 can inspect the DOM and reason
                  about how elements are plotted in space, including layering, which gives agents a
                  clearer sense of what the page is actually doing while they work.
                </p>
                <p>
                  Combined with immediate console and network visibility, the stream starts to feel
                  like a collective working consciousness your agents can operate inside rather than
                  a pile of disconnected tools.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                {
                  title: 'Browser command surface',
                  desc: 'Read and write through Chrome DevTools Protocol without waiting on an extension loop.',
                },
                {
                  title: 'Live feedback while acting',
                  desc: 'Inject CSS, run JavaScript, inspect the DOM, and immediately see console and network consequences.',
                },
                {
                  title: 'Precise delegation',
                  desc: 'Give different agents different slices of the stream so each one stays narrow, useful, and fast.',
                },
              ].map((item) => (
                <div key={item.title} className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-4">
                  <p className="text-[15px] text-d8-text mb-1" style={{ fontWeight: 500 }}>
                    {item.title}
                  </p>
                  <p className="text-[14px] text-d8-text-muted leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="px-4 py-16 md:py-20 border-t border-d8-border relative">
        <div className="absolute inset-0 bg-d8-surface-1/20" />
        <div className="mx-auto max-w-[960px] relative z-10">
          <SectionLabel>FREE AND PRO</SectionLabel>
          <div className="max-w-[760px] mx-auto mb-8 text-center md:mx-0 md:text-left">
            <h2 className="text-[28px] md:text-[40px] tracking-[-0.03em] text-d8-text">
              Free proves the model. Pro makes it interactive.
            </h2>
            <p className="mt-5 text-[16px] text-d8-text-muted leading-relaxed">
              The query layer should be easy to adopt. The command layer is where paid work begins.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-6">
              <p className="text-[13px] text-d8-free tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>
                FREE
              </p>
              <p className="text-[34px] text-d8-text font-serif tracking-[-0.02em]">$0</p>
              <p className="text-[14px] text-d8-text-muted mb-6">
                Observe and query the stream.
              </p>
              <ul className="space-y-2 mb-6">
                {[
                  'Shared stream visibility',
                  'Query, checkpoint, subscribe, and inspect',
                  'Local durable storage',
                  'Fast path to proving the model before paying',
                ].map((item) => (
                  <li key={item} className="text-[14px] text-d8-text-muted flex items-start gap-2">
                    <span className="text-d8-free mt-0.5">&#10003;</span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/start"
                className="block text-center px-4 py-2.5 border border-d8-free/40 text-d8-free rounded-[4px] text-[14px] tracking-[0.02em] hover:bg-d8-free/8 transition-colors duration-200"
                style={{ fontWeight: 600 }}
              >
                Start Free
              </Link>
            </div>

            <div className="border border-d8-primary/40 rounded-[8px] bg-d8-surface-2 p-6">
              <p className="text-[13px] text-d8-primary tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>
                PRO
              </p>
              <p className="text-[34px] text-d8-text font-serif tracking-[-0.02em]">
                $100<span className="text-[16px] text-d8-text-muted">/year</span>
              </p>
              <p className="text-[14px] text-d8-text-muted mb-6">
                Command and control through connected systems.
              </p>
              <ul className="space-y-2 mb-6">
                {[
                  'Everything in Free',
                  'Chrome DevTools command surface',
                  'DOM, JavaScript, CSS, screenshots, and viewport tools',
                  'Action layer for real autonomy loops',
                ].map((item) => (
                  <li key={item} className="text-[14px] text-d8-text-muted flex items-start gap-2">
                    <span className="text-d8-primary mt-0.5">&#10003;</span>
                    {item}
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

          <div className="mt-6 max-w-[760px] mx-auto md:mx-0 text-[14px] text-d8-text-muted leading-relaxed space-y-3 text-center md:text-left">
            <p>
              The free tier is intentionally generous because we think this model matters and we
              want it to spread. If Daemon8 becomes part of the default toolkit, the software wins.
            </p>
            <p>
              Business reality still exists. If free usage far outpaces paid support, the pricing
              model may have to move. That is not the current goal. It is the constraint any serious
              developer tool eventually has to face.
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 md:py-20 border-t border-d8-border">
        <div className="mx-auto max-w-[760px]">
          <SectionLabel>FAQ</SectionLabel>
          <FAQ />
        </div>
      </section>

      <section id="contact" className="px-4 py-16 md:py-24 border-t border-d8-border relative">
        <div className="absolute inset-0 bg-d8-surface-1/40" />
        <div className="mx-auto max-w-[560px] relative z-10 text-center md:text-left">
          <SectionLabel>CONTACT</SectionLabel>
          <h2 className="text-[24px] md:text-[36px] tracking-[-0.02em] text-d8-text mb-3">
            Get in touch
          </h2>
          <p className="text-[15px] text-d8-text-muted mb-8 leading-relaxed">
            Questions, feedback, bugs, partnerships, or a sharp use case we should know about.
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
