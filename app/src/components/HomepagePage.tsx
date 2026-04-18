import { Link } from '@tanstack/react-router'
import { ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Wordmark } from './Wordmark'
import { ProofTerminal } from './ProofTerminal'
import { ContactForm } from './ContactForm'
import { Footer } from './Footer'
import { Route as MarketingRoute } from '../routes/_marketing'

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="text-[13px] tracking-[0.05em] text-d8-text-muted mb-4"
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
    a: 'Not necessarily. Existing logs continue to exist as they are. Daemon8 brings their output into one place and gives it structure once it lands.',
  },
  {
    q: 'Is this only for browser work?',
    a: 'No. Browser console and network output are strong early inputs, but Daemon8 is built for more than browser work: applications, devices, agent context, and other system output can all feed the same durable stream over time.',
  },
  {
    q: 'Does observation data leave my machine?',
    a: 'The runtime stream is stored locally, so the work stays close and the context stays yours.',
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


export function HomepagePage() {
  const { user } = MarketingRoute.useLoaderData()
  return (
    <div>
      <section className="px-4 pt-20 md:pt-16 pb-16 md:pb-20">
        <div className="mx-auto max-w-[960px]">
          <div className="max-w-[640px]">
            <div>
              <Wordmark size="lg" />
            </div>
            <p className="mt-5 text-[10px] md:text-[12px] tracking-[0.05em] text-d8-text-muted leading-relaxed max-w-[560px]" style={{ fontWeight: 500 }}>
              Centralized logging for rich agentic autonomy
            </p>
            <h1 className="mt-7 text-[clamp(1.35rem,4.8vw,2.75rem)] leading-[1.02] tracking-[-0.03em] text-d8-text max-w-[560px]">
              Log files are everywhere at present.
            </h1>
            <p className="mt-6 text-[15px] md:text-[18px] text-d8-text leading-relaxed max-w-[560px]">
              Log and error output currently gets scattered across the system, no convention, no
              predictability. Call it the relay tax &mdash; we&rsquo;re all paying it daily, almost
              standing in defiance of what our agentic future requires.
            </p>
            <p className="mt-5 text-[14px] md:text-[16px] text-d8-text-muted leading-relaxed max-w-[560px]">
              Daemon8 gives that noise one home, one reference point, and one shared stream where
              agents can instantly find signal, collaborate, and act with informed autonomy.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-3">
              {user ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200"
                  style={{ fontWeight: 600 }}
                >
                  Visit Dashboard
                  <ArrowRight size={15} />
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200"
                  style={{ fontWeight: 600 }}
                >
                  Get Started
                  <ArrowRight size={15} />
                </Link>
              )}
              <Link
                to="/docs"
                className="inline-flex items-center justify-center px-6 py-3 border border-d8-border-bright text-d8-text rounded-[4px] text-[14px] tracking-[0.02em] hover:bg-d8-surface-1 transition-colors duration-200"
                style={{ fontWeight: 500 }}
              >
                Read Docs
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 md:py-20 border-t border-d8-border relative">
        <div className="absolute inset-0 bg-d8-surface-1/20" />
        <div className="mx-auto max-w-[960px] relative z-10">
          <SectionLabel>CONVERGENCE</SectionLabel>
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] items-start">
            <div>
              <h2 className="text-[28px] md:text-[40px] tracking-[-0.03em] text-d8-text max-w-[620px]">
                One stream. One convention.
              </h2>
              <div className="mt-6 space-y-4 text-[16px] text-d8-text-muted leading-relaxed max-w-[620px]">
                <p>
                  Daemon8 starts by treating scattered runtime output as one thing. Browser console
                  and network activity arrive live. ADB output from Android and Vega OS can do the
                  same. Different sources, one convention.
                </p>
                <p>
                  The goal is to bring more of the stack into that same convention. Applications,
                  frameworks, services, and other local systems can feed the stream over HTTP and
                  MCP from the start, which keeps Daemon8 cross-platform, language-agnostic, and
                  framework-agnostic.
                </p>
                <p>
                  More local sources come next. Longer term, the same convention can extend across
                  machines and servers without giving up the idea of one queryable stream.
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
                  Daemon8 is built to stay durable while the stream keeps moving. The point is not
                  to collect a fragile burst of output. The point is to keep context available,
                  stable, and queryable while real work is happening.
                </p>
                <p>
                  That matters even more once multiple sources are flowing at once. Browser output,
                  device output, local applications, and agent findings all add up quickly.
                  Daemon8 is built so that load does not turn into drift.
                </p>
              </div>
            </div>

            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 md:p-6">
              <h3 className="text-[22px] md:text-[28px] tracking-[-0.02em] text-d8-text">
                Signal, not noise.
              </h3>
              <div className="mt-4 space-y-4 text-[15px] text-d8-text-muted leading-relaxed">
                <p>
                  Daemon8 includes the tooling to manage a large stream and pull targeted lenses
                  from it. Checkpoints, kind tags, origin patterns, and query filters let each
                  agent focus on the slice of context it actually needs.
                </p>
                <p>
                  That only works if the data coming in is cleaned up on the way. Daemon8 makes a
                  point to normalize observations as they arrive, which keeps extraction more
                  direct and less cryptic than the older log-aggregation tools developers have had
                  to tolerate for years.
                </p>
                <p>
                  The current stream is already rich with local app output, browser activity, and
                  ADB data. More input sources come next, along with more ways to extract useful
                  structure from what the system is seeing.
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
              <h2 className="text-[28px] md:text-[40px] tracking-[-0.03em] text-d8-text max-w-[540px]">
                Shared context. Simple coordination.
              </h2>
              <div className="mt-5 space-y-4 text-[16px] text-d8-text-muted leading-relaxed max-w-[540px]">
                <p>
                  Daemon8 gives multiple agents a durable place to review the same stream. That
                  simple shift unlocks a much more powerful style of multi-agent work.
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
                  . The work is still early, but there's been good progress already. The{" "}
                  <Link
                    to="/docs/$slug"
                    params={{ slug: "multi-agent-coordination" }}
                    className="text-d8-primary hover:opacity-80 transition-opacity"
                  >
                    docs
                  </Link>{" "}
                  pick up from there.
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
              <h2 className="text-[28px] md:text-[40px] tracking-[-0.03em] text-d8-text max-w-[560px]">
                Free observes. Pro acts.
              </h2>
              <div className="mt-5 space-y-4 text-[16px] text-d8-text-muted leading-relaxed max-w-[560px]">
                <p>
                  Pro adds the Chrome DevTools action surface. That includes DOM reads, DOM-aware
                  inspection, JavaScript evaluation, CSS injection, viewport control, screenshots,
                  and other active browser commands delivered from the terminal.
                </p>
                <p>
                  The browser layer is backed by a custom{' '}
                  <Link
                    to="/docs/$slug"
                    params={{ slug: 'monitor-browser-activity' }}
                    className="text-d8-primary hover:opacity-80 transition-opacity"
                  >
                    CDP implementation
                  </Link>
                  . It goes beyond image capture, giving agents direct DOM visibility and a
                  clearer sense of how elements are layered and positioned while they work.
                </p>
                <p>
                  Combined with immediate console and network visibility, the stream starts to feel
                  like a shared stream of consciousness instead of disconnected
                  tools and scattered tabs.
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
          <div className="max-w-[760px] mb-8">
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
                  'Action layer for informed autonomy',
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

          <div className="mt-6 max-w-[760px] text-[14px] text-d8-text-muted leading-relaxed space-y-3">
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
        <div className="mx-auto max-w-[560px] relative z-10">
          <SectionLabel>CONTACT</SectionLabel>
          <h2 className="text-[24px] md:text-[36px] tracking-[-0.02em] text-d8-text mb-3">
            Get in touch
          </h2>
          <p className="text-[15px] text-d8-text-muted mb-4 leading-relaxed">
            Questions, feedback, or a sharp use case we should know about.
          </p>
          <p className="text-[14px] text-d8-text-muted mb-8 leading-relaxed">
            Bug reports and feature requests are tracked on{' '}
            <a
              href="https://github.com/havy-tech/daemon8-community"
              target="_blank"
              rel="noopener noreferrer"
              className="text-d8-primary hover:underline"
            >
              GitHub
            </a>
            .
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
