import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { HighlightedCodeBlock as CodeBlock } from '#/components/HighlightedCodeBlock'

type DocsGroupId = 'start-here' | 'user-guide' | 'reference'

export type DocsGroup = {
  id: DocsGroupId
  label: string
}

export type DocsPage = {
  slug: string
  title: string
  navLabel: string
  group: DocsGroupId
  description: string
  body: ReactNode
}

export const DOCS_GROUPS: DocsGroup[] = [
  { id: 'start-here', label: 'Start Here' },
  { id: 'user-guide', label: 'User Guide' },
  { id: 'reference', label: 'Reference' },
]

function Callout({ children }: { children: ReactNode }) {
  return (
    <div className="border-l-2 border-d8-primary bg-d8-surface-1 px-4 py-3 my-5 rounded-r-[4px]">
      <div className="text-[14px] text-d8-text-muted leading-relaxed">{children}</div>
    </div>
  )
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-[18px] md:text-[22px] font-sans text-d8-text tracking-[-0.02em] mt-10 mb-3">
      {children}
    </h2>
  )
}

function CommandCode({ children }: { children: ReactNode }) {
  return (
    <code className="inline-flex items-center rounded-[4px] border border-d8-border-bright bg-d8-surface-1 px-2 py-1 font-mono text-[12px] text-d8-text">
      {children}
    </code>
  )
}

function SimpleTable({
  headers,
  rows,
  colWidths,
}: {
  headers: string[]
  rows: ReactNode[][]
  colWidths?: string[]
}) {
  return (
    <div className="overflow-x-auto my-5">
      <table className="w-full text-[14px]">
        {colWidths && (
          <colgroup>
            {colWidths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
        )}
        <thead>
          <tr className="border-b border-d8-border bg-d8-surface-1">
            {headers.map((header) => (
              <th
                key={header}
                className="text-left py-2.5 pl-3 pr-4 text-[11px] uppercase tracking-[0.1em] text-d8-text"
                style={{ fontWeight: 600 }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-d8-border/50 align-top">
              {row.map((cell, index) => (
                <td
                  key={index}
                  className={`py-3 pl-3 ${index < row.length - 1 ? 'pr-6' : ''} ${index === 0 ? 'text-d8-text' : 'text-d8-text-muted'} leading-relaxed`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export const DOCS_PAGES: DocsPage[] = [
  {
    slug: 'why-daemon8-exists',
    title: 'Why Daemon8 Exists',
    navLabel: 'Why Daemon8 Exists',
    group: 'start-here',
    description:
      'The old logging model assumed humans would always do the stitching.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Most developers don't need this problem explained to them. They've lived it.
          One service writes to stdout. Another writes to some obscure file(s) on the filesystem. The
          browser has its own console. Mobile emulators write somewhere else. Logging timestamps
          continue with ad-hoc formatting. The pain is real because the sprawl is real.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          For a long time, this has been normal. Humans have been expected to know where
          the useful output lived, go get it, and carry it from place to place. That was
          the deal. The machine produced output. The human did the stitching.
        </p>

        <SectionTitle>The Old Deal</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Conventional logging made sense when humans were the only consumers and the cost
          of scattered output has mostly beeen accepted as part of the job. That assumption is
          what no longer holds. Modern development creates robust output across apps,
          browsers, devices, terminals, and conversations. Up until now, it's still isolated.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          The result is not just messy. It is expensive. Time disappears into hunting,
          filtering, relaying, and re-explaining facts your system already knows.
        </p>

        <SectionTitle>What Agents Expose</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Agentic development has exposed this waste as impossible to ignore. An agent can read a
          codebase in seconds, but it still has no insight into the broader context that's constantly flowing through your system. 
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          That is the real break. Once agents enter the workflow, the old model stops
          looking merely inconvenient and the entire foundation needs to be revisited from 1st principles.
        </p>

        <SimpleTable
          headers={['What Usually Happens', 'What It Costs']}
          rows={[
            ['Runtime evidence is scattered across tools and files', 'You spend time locating truth before you can use it'],
            ['Agents only know what you manually relay', 'Their help starts late and loses fidelity'],
            ['Findings live inside one session at a time', 'The next person or agent starts over'],
          ]}
        />

        <Callout>
          Daemon8 exists to remove the 'relay tax' we've always had to pay, until now.
        </Callout>
      </>
    ),
  },
  {
    slug: 'from-logs-to-a-shared-stream',
    title: 'From Logs To A Shared Stream',
    navLabel: 'From Logs To A Shared Stream',
    group: 'start-here',
    description:
      'Start with logs. Then widen the frame to everything else developers actually use to reason about a system.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          But the problem is already bigger than logs. Browser output matters. Network
          failures matter. Android output matters. Agent findings matter. Handoffs and
          notes matter. They are all part of the same attempt to understand what happened.
        </p>

        <SectionTitle>The Shift</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          That is the shift. Once those things are treated as one class of useful system
          evidence, the primitive changes. You don't want five better viewers and three
          better consoles. You want one place where useful observations can be extracted,
          whether by human or agent.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          This is also why agentic output and conversation belong here. Plans, partial
          answers, agent findings — these aren't side chatter. They're part of the
          operational context. So long as they're siloed across isolated sessions, the
          whole workflow keeps paying the relay tax: copying, restating, and re-explaining
          context that already exists somewhere in the system.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          The product boundary follows that same shape. Free gives you the query layer.
          Pro adds the command layer. First the stream becomes visible. Then it becomes
          interactive.
        </p>

        <SimpleTable
          headers={['Old Model', 'Shared-Stream Model']}
          rows={[
            ['Logs live in separate tools', 'Observations from many sources land in one stream'],
            ['Conversations sit outside runtime evidence', 'Findings can live alongside runtime facts'],
            ['Humans move context by hand', 'Humans and agents can query the same trail'],
          ]}
        />

        <SectionTitle>What The Stream Changes</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          A shared stream turns scattered output into durable context. What happened can
          still be there later. One agent can leave something behind for another. The human
          stops being the only thing holding the trail together.
        </p>

        <SectionTitle>What's Feeding The Stream Today</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          This is the first release. The input surface is intentionally focused — what's
          here works well, and there's considerably more planned.
        </p>
        <SimpleTable
          headers={['Source', 'How It Works']}
          rows={[
            [
              'MCP (query)',
              'Agents write directly into the stream via debug_ingest, and read from it via debug_observe. No relay required.',
            ],
            [
              'Browser (Chrome CDP)',
              'Once connected, console output and network requests flow automatically as you browse. No manual export. Any agent can query them immediately.',
            ],
            [
              'Android (ADB / Logcat)',
              'When an ADB-connected device or emulator is detected, Daemon8 starts listening automatically. Logcat output flows into the stream. On Vega Virtual Device (VVD), device logs flow in via the ADB bridge using loggingctl.',
            ],
          ]}
        />
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Coming next: SDKs and ingest libraries for every major language, plus lightweight
          framework wrappers so that SQL queries, exceptions, and application logs flow
          directly into Daemon8 as they happen — no manual relay, no copy-paste. When that
          surface is in place, an agent will simply ask what's happening and the answer
          will already be there.
        </p>
      </>
    ),
  },
  {
    slug: 'free-vs-pro',
    title: 'Free Vs Paid',
    navLabel: 'Free Vs Paid',
    group: 'start-here',
    description:
      'Free is the query layer. Paid is the command layer.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Keep the commercial model simple:
        </p>
        <p className="text-[18px] text-d8-text mt-4" style={{ fontWeight: 500 }}>
          Free or $100/year. Unlimited devices.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Keep the product split just as simple:
        </p>
        <p className="text-[16px] text-d8-text leading-relaxed mt-2">
          Free lets you observe and query the stream. Paid lets you act through it.
        </p>

        <SectionTitle>What Free Gives You</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Free is the full query layer. It is enough to make the shared-stream model real.
          You can install the daemon, connect your tool, inspect what the daemon can see,
          write observations into the stream, and reuse that context across sessions.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>
            the six core MCP tools:{' '}
            <code className="font-mono text-d8-text text-[13px]">debug_summary</code>,{' '}
            <code className="font-mono text-d8-text text-[13px]">debug_observe</code>,{' '}
            <code className="font-mono text-d8-text text-[13px]">debug_checkpoint</code>,{' '}
            <code className="font-mono text-d8-text text-[13px]">debug_ingest</code>,{' '}
            <code className="font-mono text-d8-text text-[13px]">debug_subscribe</code>,
            and <code className="font-mono text-d8-text text-[13px]">debug_connections</code>
          </li>
          <li>shared context across sessions, agents, and local workflows</li>
          <li>the ability to prove the model before you pay</li>
        </ul>

        <SectionTitle>What Paid Adds</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Paid adds the command layer. That is where an agent stops at seeing what
          happened and starts acting through connected systems in response.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>
            two Pro MCP tools: <code className="font-mono text-d8-text text-[13px]">debug_act</code>{' '}
            and <code className="font-mono text-d8-text text-[13px]">debug_connect</code>
          </li>
          <li>browser actions and inspection such as screenshots, DOM reads, JS evaluation, storage work, navigation, and viewport changes</li>
          <li>an interactive stream, not only an observable one</li>
        </ul>

        <Callout>
          Free lets you query the stream. Paid lets you command through it.
        </Callout>
      </>
    ),
  },
  {
    slug: 'quickstart',
    title: 'Quickstart',
    navLabel: 'Quickstart',
    group: 'start-here',
    description:
      'The shortest path from install to proof.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          This page is not about understanding everything. It is about proving the loop.
          Install the daemon, connect one tool, write one observation, and confirm you
          can read it back.
        </p>

        <SectionTitle>1. Install Daemon8</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Copy the install command from your dashboard. It is tied to your account-backed
          setup flow.
        </p>
        <CodeBlock code={`curl -fsSL https://daemon8.ai/install/YOUR_KEY | sh`} lang="bash" />

        <SectionTitle>2. Connect Your AI Tool</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Run setup so your tool knows how to talk to the daemon.
        </p>
        <CodeBlock code={`daemon8 setup`} lang="bash" />

        <SectionTitle>3. Send One Observation</SectionTitle>
        <CodeBlock
          code={`curl -X POST http://localhost:9077/ingest \\
  -H "Content-Type: application/json" \\
  -d '{
    "kind": "log",
    "app": "quickstart",
    "severity": "info",
    "data": {
      "message": "daemon8 quickstart reached the stream"
    }
  }'`}
          lang="bash"
        />

        <SectionTitle>4. Ask Your Agent To Read It</SectionTitle>
        <CodeBlock
          code={`Use debug_summary first, then call debug_observe and tell me whether you can see the quickstart observation.`}
          lang="text"
        />

        <SectionTitle>What Just Happened</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          You wrote one piece of output into the local daemon. The daemon stored it as a
          durable observation. Your tool then queried that observation through MCP. That
          is the core loop: something writes, something reads, and the context no longer
          depends on copy-paste.
        </p>

        <Callout>
          If this worked, continue to{' '}
          <Link to="/docs/$slug" params={{ slug: 'connect-your-ai-tool' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Connect Your AI Tool
          </Link>
          {' '}or{' '}
          <Link to="/docs/$slug" params={{ slug: 'send-application-telemetry' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Send Application Telemetry
          </Link>
          . If it did not, go straight to{' '}
          <Link to="/docs/$slug" params={{ slug: 'troubleshooting' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Troubleshooting
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: 'user-guide',
    title: 'User Guide',
    navLabel: 'User Guide',
    group: 'user-guide',
    description:
      'Use these pages when you want to put the model to work.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Start Here explains the model. The User Guide is where you use it. These pages
          focus on practical work: connect a tool, write useful output, share context,
          and recover quickly when the loop breaks.
        </p>

        <SimpleTable
          headers={['If You Need To...', 'Read This']}
          rows={[
            ['Connect Daemon8 to your coding tool', 'Connect Your AI Tool'],
            ['Write output from your app into the stream', 'Send Application Telemetry'],
            ['Share context between more than one agent', 'Multi-Agent Coordination'],
            ['Understand what telemetry is collected', 'Telemetry And Privacy'],
            ['Recover from a broken first-run setup', 'Troubleshooting'],
          ]}
        />

        <Callout>
          If you just finished Quickstart, the next best page is{' '}
          <Link to="/docs/$slug" params={{ slug: 'connect-your-ai-tool' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Connect Your AI Tool
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: 'connect-your-ai-tool',
    title: 'Connect Your AI Tool',
    navLabel: 'Connect Your AI Tool',
    group: 'user-guide',
    description:
      'Run setup so your coding tool can discover Daemon8 through MCP.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Once Daemon8 is installed, the next job is simple: let your coding tool see it.
          In practice that means writing the MCP configuration your tool already expects.
        </p>

        <SectionTitle>The Command</SectionTitle>
        <CodeBlock code={`daemon8 setup`} lang="bash" />

        <SectionTitle>What MCP Means Here</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          MCP is the bridge between your coding tool and Daemon8. You don't need the
          protocol details here. The important part is that setup gives your tool the
          configuration it needs so the daemon appears as a usable tool surface.
        </p>

        <SectionTitle>What Setup Does</SectionTitle>
        <SimpleTable
          headers={['Step', 'Result']}
          rows={[
            ['Find the right config location', 'Daemon8 writes where your tool already expects'],
            ['Register the daemon tool surface', 'Your tool can discover the MCP server and its tools'],
            ['Preserve your account-backed install flow', 'Setup continues from the install token you already used'],
          ]}
        />

        <SectionTitle>What To Check Next</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          After setup, ask your tool to call{' '}
          <code className="font-mono text-d8-text text-[13px]">debug_summary</code>{' '}
          first, then{' '}
          <code className="font-mono text-d8-text text-[13px]">debug_observe</code>.
          That tells you whether the tool can see the daemon and whether the stream is
          readable.
        </p>
        <CodeBlock
          code={`Use debug_summary first, then call debug_observe and tell me what the daemon can currently see.`}
          lang="text"
        />

        <Callout>
          If setup works, the next useful step is{' '}
          <Link to="/docs/$slug" params={{ slug: 'send-application-telemetry' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Send Application Telemetry
          </Link>
          . If it doesn't, use{' '}
          <Link to="/docs/$slug" params={{ slug: 'troubleshooting' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Troubleshooting
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: 'send-application-telemetry',
    title: 'Send Application Telemetry',
    navLabel: 'Send Application Telemetry',
    group: 'user-guide',
    description:
      'Write one event into the stream over HTTP and query it back.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Start small. You don't need an SDK migration or a large rollout to prove the
          model. One useful write is enough.
        </p>

        <SectionTitle>Write One Observation</SectionTitle>
        <CodeBlock
          code={`curl -X POST http://localhost:9077/ingest \\
  -H "Content-Type: application/json" \\
  -d '{
    "kind": "log",
    "app": "checkout",
    "severity": "info",
    "data": {
      "message": "payment attempt started"
    }
  }'`}
          lang="bash"
        />

        <SectionTitle>What Matters In The Payload</SectionTitle>
        <SimpleTable
          headers={['Field', 'Why It Helps']}
          rows={[
            ['kind', 'Tells Daemon8 what sort of observation this is'],
            ['app', 'Gives you a stable source name to filter on later'],
            ['severity', 'Helps both humans and agents prioritize what they are looking at'],
            ['data', 'Carries the actual message or structured detail'],
          ]}
        />

        <SectionTitle>Query It Back</SectionTitle>
        <CodeBlock
          code={`Use debug_observe and tell me whether you can see the "payment attempt started" observation from app "checkout".`}
          lang="text"
        />

        <SectionTitle>Why This Matters</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The moment your app writes into the stream, that output stops being trapped in
          one local surface. It becomes durable context your tool can query later.
        </p>

        <Callout>
          If you want the exact endpoint and payload shape, continue to{' '}
          <Link to="/docs/$slug" params={{ slug: 'http-ingest' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            HTTP Ingest
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: 'multi-agent-coordination',
    title: 'Multi-Agent Coordination',
    navLabel: 'Multi-Agent Coordination',
    group: 'user-guide',
    description:
      'Use the stream as shared context so one agent can leave work behind for another.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Agents work in isolation by default. One session finds something useful. Another
          starts later with no access to that trail. The human restates the same context
          again. Daemon8 is meant to reduce that repetition by giving useful findings a
          shared place to live.
        </p>

        <SectionTitle>A Small Coordination Loop</SectionTitle>
        <CodeBlock
          code={`Use debug_ingest to write a note into the stream:

{
  "app": "agent-a",
  "data": {
    "message": "Found the checkout timeout in the payment callback"
  }
}`}
          lang="text"
        />
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Then have another agent call{' '}
          <code className="font-mono text-d8-text text-[13px]">debug_observe</code>{' '}
          with that source name or message fragment.
        </p>

        <SectionTitle>What Changed</SectionTitle>
        <SimpleTable
          headers={['Without A Shared Stream', 'With Daemon8']}
          rows={[
            ['A finding lives inside one isolated session', 'A finding becomes queryable context'],
            ['Humans relay the same handoff repeatedly', 'The next agent can query the stream directly'],
            ['Useful context disappears with the conversation', 'Useful context can stay durable and visible'],
          ]}
        />

        <SectionTitle>Keep The Goal Simple</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The point is not to make multi-agent work sound exotic. The point is to remove
          relay work. If the system keeps the context available, the human can spend more
          time on judgment and less time on repetition.
        </p>
      </>
    ),
  },
  {
    slug: 'telemetry-and-privacy',
    title: 'Telemetry And Privacy',
    navLabel: 'Telemetry And Privacy',
    group: 'user-guide',
    description:
      'A direct explanation of what Daemon8 collects, what is optional, and what is not.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Daemon8 currently has two telemetry layers. They are different. They should be
          read separately.
        </p>

        <SectionTitle>Baseline Telemetry</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          During the periodic verify flow, Daemon8 sends a baseline set of operational
          attributes. In the current setup flow, this is described as anonymous analytics
          collected on the 8-hour verify ping.
        </p>
        <SimpleTable
          headers={['Baseline Field', 'Purpose']}
          rows={[
            ['OS', 'Basic product and support context'],
            ['Environment', 'Understand where Daemon8 is running'],
            ['Daemon version', 'Track product health across versions'],
            ['Machine ID', 'Tie verify activity to a stable install identity'],
          ]}
        />
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          This layer is part of the verify behavior and is not optional while the verify
          flow is running.
        </p>

        <SectionTitle>Extended Telemetry</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Extended telemetry is opt-in during setup. The current setup flow describes it
          as richer usage data such as tool call counts, active sources, and approximate
          location derived from IP.
        </p>

        <SectionTitle>How To Read This</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The distinction is straightforward. Baseline verify attributes are part of how
          Daemon8 validates and understands the running install. Extended telemetry is a
          separate choice presented during setup. If you're evaluating the trust model,
          keep those two layers separate.
        </p>

        <Callout>
          This page is meant to stay exact. Trust comes from specificity, not tone.
        </Callout>
      </>
    ),
  },
  {
    slug: 'troubleshooting',
    title: 'Troubleshooting',
    navLabel: 'Troubleshooting',
    group: 'user-guide',
    description:
      'Check the loop first: daemon running, tool connected, observation written, observation readable.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Most first-run problems come from one break in the loop: the daemon is not
          running, the tool never connected to it, or the observation never made it into
          the stream.
        </p>

        <SectionTitle>Start With The Smallest Check</SectionTitle>
        <CodeBlock
          code={`Ask your tool to call debug_summary first. If that fails, your tool is not seeing the daemon yet.`}
          lang="text"
        />

        <SectionTitle>Common Problems</SectionTitle>
        <SimpleTable
          headers={['Problem', 'Check This First']}
          rows={[
            ["Your tool can't see any daemon tools", 'Run daemon8 setup again, then restart or reload the tool that reads MCP config'],
            ['An observation never appears', 'Confirm you sent it to http://localhost:9077/ingest and then query with debug_observe'],
            ["The install flow feels wrong or incomplete", "Copy the install command from your dashboard again so you're using the account-backed token"],
            ['You are not sure the daemon is alive', 'Use debug_summary before trying anything more specific'],
          ]}
        />

        <Callout>
          Use{' '}
          <Link to="/docs/$slug" params={{ slug: 'connect-your-ai-tool' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Connect Your AI Tool
          </Link>
          {' '}if the MCP surface is missing, or{' '}
          <Link to="/docs/$slug" params={{ slug: 'send-application-telemetry' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Send Application Telemetry
          </Link>
          {' '}if the write path into the stream is the issue.
        </Callout>
      </>
    ),
  },
  {
    slug: 'reference',
    title: 'CLI Reference',
    navLabel: 'CLI',
    group: 'reference',
    description:
      'Every daemon8 command, what it does, and when to reach for it.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The <code className="font-mono text-d8-text text-[13px]">daemon8</code> binary
          is the full local control surface — installation, service management, observation
          queries, browser control, and configuration. Most ongoing agent work happens
          through the MCP connection, not the CLI.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          One important note on tier: the clearest product boundary today lives at the
          MCP layer. Free is the query surface. Pro is the command surface. Some{' '}
          <code className="font-mono text-d8-text text-[13px]">daemon8 browser</code>{' '}
          subcommands reach into the same local action surface as{' '}
          <code className="font-mono text-d8-text text-[13px]">debug_act</code>, so read
          them as part of that same Pro-style command model.
        </p>

        <SectionTitle>Service</SectionTitle>
        <SimpleTable
          headers={['Command', 'What It Does']}
          colWidths={['240px', 'auto']}
          rows={[
            [<code className="font-mono text-d8-text text-[13px]">daemon8 install</code>, 'Register Daemon8 as a background service. Starts on login, restarts on crash. Run once after first install.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 uninstall</code>, 'Remove the background service. The binary stays on disk. Safe to run twice.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 status</code>, 'Show whether the daemon is running and print connection info. Supports --json and --port.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 logs [-f]</code>, 'Print daemon log output. Pass -f to follow in real time (Ctrl+C to exit).'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 serve</code>, 'Start the daemon in the foreground instead of as a service. All output goes to stderr. Use for debugging.'],
          ]}
        />

        <SectionTitle>Setup</SectionTitle>
        <SimpleTable
          headers={['Command', 'What It Does']}
          colWidths={['240px', 'auto']}
          rows={[
            [<code className="font-mono text-d8-text text-[13px]">daemon8 setup</code>, 'Run the interactive setup wizard. Handles license key activation, telemetry opt-in, browser path, and MCP config registration. Run again at any time to change preferences.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 license status</code>, 'Show current license status, tier, and expiry.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 license activate</code>, 'Activate a license key on this machine interactively.'],
          ]}
        />

        <SectionTitle>Observation (Free)</SectionTitle>
        <SimpleTable
          headers={['Command', 'What It Does']}
          colWidths={['240px', 'auto']}
          rows={[
            [<code className="font-mono text-d8-text text-[13px]">daemon8 tail</code>, 'Stream observations in real time as they arrive. Supports --kind, --severity, --origin, --text, --json.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 query</code>, 'Query stored observations from the local stream. Supports --kind, --severity, --origin, --text, --since, --limit, --json.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 connections</code>, 'List active sources currently feeding the stream (browser, ADB, apps). Supports --json and --port.'],
          ]}
        />

        <SectionTitle>Browser Control (Pro-equivalent)</SectionTitle>
        <SimpleTable
          headers={['Command', 'What It Does']}
          colWidths={['240px', 'auto']}
          rows={[
            [<code className="font-mono text-d8-text text-[13px]">daemon8 browser tabs</code>, 'List all monitored browser tabs with their IDs and URLs.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 browser eval</code>, 'Evaluate a JavaScript expression in a browser tab and print the result.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 browser screenshot</code>, 'Capture a PNG from a browser tab. Optionally scoped to a CSS selector.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 browser dom</code>, 'Print the rendered DOM HTML for the full page or a specific selector.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 browser inject-css</code>, 'Inject a CSS string into a browser tab.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 browser revert-css</code>, 'Remove all previously injected CSS from a tab.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 browser perf</code>, 'Read performance counters from a browser tab.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 browser set-viewport</code>, 'Set viewport dimensions and enable mobile emulation.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 browser clear-viewport</code>, 'Restore the browser tab to desktop viewport defaults.'],
          ]}
        />

        <SectionTitle>Configuration</SectionTitle>
        <SimpleTable
          headers={['Command', 'What It Does']}
          colWidths={['240px', 'auto']}
          rows={[
            [<code className="font-mono text-d8-text text-[13px]">daemon8 config show</code>, 'Print the fully resolved configuration, including defaults.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 config path</code>, 'Print the path to the config file Daemon8 is reading from.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 config set &lt;key&gt; &lt;val&gt;</code>, 'Set a config value by dotted key path (e.g. browser.path, server.port). Some keys hot-reload without restarting.'],
          ]}
        />

        <SectionTitle>Diagnostics</SectionTitle>
        <SimpleTable
          headers={['Command', 'What It Does']}
          colWidths={['240px', 'auto']}
          rows={[
            [<code className="font-mono text-d8-text text-[13px]">daemon8 doctor [--fix]</code>, 'Diagnose common configuration and environment issues. Pass --fix to attempt automatic repairs.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 channel</code>, 'Run the real-time alert relay. Used by Claude Code to receive pushed high-severity observations.'],
            [<code className="font-mono text-d8-text text-[13px]">daemon8 completions &lt;shell&gt;</code>, 'Generate shell completions. Supported shells: bash, elvish, fish, powershell, zsh.'],
          ]}
        />

        <Callout>
          MCP tool documentation is in{' '}
          <Link to="/docs/$slug" params={{ slug: 'mcp-tools' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            MCP Tools
          </Link>
          . The HTTP write path is in{' '}
          <Link to="/docs/$slug" params={{ slug: 'http-ingest' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            HTTP Ingest
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: 'configuration',
    title: 'Configuration',
    navLabel: 'Configuration',
    group: 'reference',
    description:
      'Settings Daemon8 stores locally and how to change them.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Daemon8 stores its configuration in a local SQLite database. Most settings are
          set during <code className="font-mono text-d8-text text-[13px]">daemon8 setup</code>{' '}
          and can be reconfigured by running setup again.
        </p>

        <SectionTitle>Runtime Settings</SectionTitle>
        <SimpleTable
          headers={['Setting', 'Default', 'Description']}
          rows={[
            ['Port', '9077', 'The localhost port the daemon listens on for HTTP ingest and the MCP endpoint.'],
            ['Log retention', '72 hours', 'How long observations are kept in the local stream before being pruned.'],
            ['Extended telemetry', 'Off', 'Opt-in usage data (tool call counts, active sources). Set during setup.'],
          ]}
        />

        <SectionTitle>Connection Settings</SectionTitle>
        <SimpleTable
          headers={['Setting', 'Description']}
          rows={[
            ['Browser attach', 'Daemon8 automatically discovers and attaches to a running Chrome instance via CDP. No manual configuration required.'],
            ['ADB attach', 'When an ADB-connected device or emulator is detected, Daemon8 begins capturing logcat output automatically.'],
          ]}
        />

        <Callout>
          To reconfigure after initial setup, run{' '}
          <code className="font-mono text-d8-text text-[13px]">daemon8 setup</code> again.
          The wizard will walk through the configurable preferences without affecting your
          license key or service registration.
        </Callout>
      </>
    ),
  },
  {
    slug: 'mcp-tools',
    title: 'MCP Tools',
    navLabel: 'MCP Tools',
    group: 'reference',
    description:
      'Eight tools total. Six are the free query layer. Two are the Pro command layer.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The MCP tool surface is the cleanest expression of the product split. Six tools
          make up the free query layer. Two more tools make up the Pro command layer.
          Tier enforcement happens at daemon startup: Pro tools are never registered in
          Free mode, so they cannot be called or even listed.
        </p>

        <SectionTitle>Free Query Tools (6)</SectionTitle>
        <SimpleTable
          headers={['Tool', 'What It Does']}
          colWidths={['200px', 'auto']}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">debug_summary</code>,
              'Health snapshot of the daemon. Returns tier, active connections (browser, ADB, apps), and recent observation counts. Start here when you are unsure what the daemon can currently see.',
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">debug_observe</code>,
              'Query the observation stream. Filter by kind (log, http_exchange, js_exception, lifecycle, etc.), severity, origin (app, browser, device), or text. Use since_checkpoint for incremental polling.',
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">debug_checkpoint</code>,
              'Mark the current position in the stream. Returns a checkpoint ID. Pass it to debug_observe via since_checkpoint to see only what happened after a specific point.',
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">debug_ingest</code>,
              'Write an observation into the stream. Use for agent notes, findings, metrics, or messages to other agents. Accepts source, severity, and a free-form data payload.',
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">debug_subscribe</code>,
              'Register a real-time alert for the current session. Observations matching your filters (kind, severity, origin, text) are pushed directly into the session as they arrive. No polling needed for critical events.',
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">debug_connections</code>,
              'List every active source currently feeding the stream. Shows connected browsers (with tab info), ADB-connected devices and emulators, and named app sources that have ingested observations.',
            ],
          ]}
        />

        <SectionTitle>Pro Command Tools (2)</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Pro tools are the command surface. They are fully absent from the Free tool
          router, so below Pro they do not fail with a permission error. They are simply
          not there.
        </p>
        <SimpleTable
          headers={['Tool', 'What It Does']}
          colWidths={['200px', 'auto']}
          rows={[
            [
              <code className="font-mono text-d8-text text-[13px]">debug_act</code>,
              <>
                Browser and device control. Actions: <code className="font-mono text-d8-text text-[12px]">eval_js</code>, <code className="font-mono text-d8-text text-[12px]">screenshot</code>, <code className="font-mono text-d8-text text-[12px]">get_dom</code>, <code className="font-mono text-d8-text text-[12px]">navigate</code>, <code className="font-mono text-d8-text text-[12px]">inject_css</code>, <code className="font-mono text-d8-text text-[12px]">revert_css</code>, <code className="font-mono text-d8-text text-[12px]">set_viewport</code>, <code className="font-mono text-d8-text text-[12px]">clear_viewport</code>, <code className="font-mono text-d8-text text-[12px]">get_perf_metrics</code>, <code className="font-mono text-d8-text text-[12px]">list_tabs</code>, <code className="font-mono text-d8-text text-[12px]">network_conditions</code>, <code className="font-mono text-d8-text text-[12px]">storage_inspect</code>, <code className="font-mono text-d8-text text-[12px]">storage_set</code>, <code className="font-mono text-d8-text text-[12px]">storage_clear</code>, <code className="font-mono text-d8-text text-[12px]">element_at_point</code>. All browser actions target tabs via an optional tab_id. Device screenshots are available via ADB device serial.
              </>,
            ],
            [
              <code className="font-mono text-d8-text text-[13px]">debug_connect</code>,
              'Override the Chrome DevTools Protocol (CDP) endpoint. Default is http://localhost:9222. The daemon auto-discovers and reconnects on its own — only use this if Chrome is on a non-standard port. Do not call this for reconnection troubleshooting; the daemon handles that automatically.',
            ],
          ]}
        />

        <SectionTitle>Recommended Call Order</SectionTitle>
        <CodeBlock
          code={`1. debug_summary          — confirm the daemon is alive and what it sees
2. debug_checkpoint       — mark a before-state before making changes
3. debug_observe          — read what is in the stream (use since_checkpoint for delta)
4. debug_ingest           — write findings or notes for this session or another agent
5. debug_act              — take action in the browser (Pro only)`}
          lang="text"
        />
      </>
    ),
  },
  {
    slug: 'http-ingest',
    title: 'HTTP Ingest',
    navLabel: 'HTTP Ingest',
    group: 'reference',
    description:
      'The local HTTP write path for sending structured observations into Daemon8.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Use HTTP ingest when your app, service, or script needs to write directly into
          the local stream over localhost.
        </p>

        <SectionTitle>Endpoint</SectionTitle>
        <CodeBlock code={`POST http://localhost:9077/ingest`} lang="http" />

        <SectionTitle>Minimum Useful Payload</SectionTitle>
        <CodeBlock
          code={`{
  "kind": "log",
  "app": "checkout",
  "severity": "info",
  "data": {
    "message": "payment attempt started"
  }
}`}
          lang="json"
        />

        <SectionTitle>Field Notes</SectionTitle>
        <SimpleTable
          headers={['Field', 'Purpose']}
          rows={[
            ['kind', 'Observation category'],
            ['app', 'Source name used for filtering and grouping'],
            ['severity', 'Signal level for the observation'],
            ['data', 'Structured payload carried into the stream'],
          ]}
        />

        <SectionTitle>What Happens Next</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Once the daemon accepts the payload, the observation becomes available to{' '}
          <code className="font-mono text-d8-text text-[13px]">debug_observe</code> and
          the rest of the shared-stream workflow.
        </p>
      </>
    ),
  },
]

export const DOCS_PAGE_BY_SLUG = Object.fromEntries(
  DOCS_PAGES.map((page) => [page.slug, page]),
) as Record<string, DocsPage>
