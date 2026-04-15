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

function SimpleTable({
  headers,
  rows,
}: {
  headers: string[]
  rows: string[][]
}) {
  return (
    <div className="overflow-x-auto my-5">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="border-b border-d8-border bg-d8-surface-1">
            {headers.map((header) => (
              <th
                key={header}
                className="text-left py-2.5 pr-4 text-[11px] uppercase tracking-[0.1em] text-d8-text"
                style={{ fontWeight: 600 }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join('|')} className="border-b border-d8-border/50 align-top">
              {row.map((cell, index) => (
                <td
                  key={`${row[0]}-${index}`}
                  className={`py-3 ${index < row.length - 1 ? 'pr-4' : ''} text-d8-text-muted leading-relaxed`}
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
          Most developers do not need this problem explained to them. They have lived it.
          One service writes to stdout. Another writes to a file you forgot about. The
          browser has its own console. The mobile emulator shows something else. A legacy
          process still timestamps everything in its own strange format. The pain is real
          because the sprawl is real.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          For a long time that was treated as normal. Humans were expected to know where
          the useful output lived, go get it, and carry it from place to place. That was
          the deal. The machine produced output. The human did the stitching.
        </p>

        <SectionTitle>The Old Deal</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Conventional logging made sense when humans were the only readers and the cost
          of scattered output was mostly accepted as part of the job. That assumption is
          what no longer holds. Modern development creates runtime evidence across apps,
          browsers, devices, terminals, and conversations. Most of it is still isolated.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          The result is not just messy. It is expensive. Time disappears into hunting,
          filtering, relaying, and re-explaining facts your system already knows.
        </p>

        <SectionTitle>What Agents Expose</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Agentic development makes the waste impossible to ignore. An agent can read a
          codebase quickly. It still cannot see what your system is doing unless you paste
          the evidence into chat, summarize the browser failure, explain which log file
          mattered, and carry the context over by hand.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          That is the real break. Once agents enter the workflow, the old model stops
          looking merely inconvenient and starts looking structurally wrong.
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
          Daemon8 exists because the relay work was never the valuable part of debugging.
          It was just the tax.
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
          Start with the familiar word: logs. That is still the right place to begin,
          because logs are where most developers first feel the pain. Too many files. Too
          many places. Too many formats. Too much effort just to answer one question.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          But the problem is already bigger than logs. Browser output matters. Network
          failures matter. Android output matters. Agent findings matter. Handoffs and
          notes matter. They are all part of the same attempt to understand what happened.
        </p>

        <SectionTitle>The Shift</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          That is the shift. Once those things are treated as one class of useful system
          evidence, the primitive changes. You do not want five better viewers and three
          better consoles. You want one place where useful observations can be written,
          queried, filtered, and revisited later.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          That is also why agent work belongs here. Plans, failures, handoffs, and partial
          answers are not side chatter. They are part of the operating context. If they
          stay trapped inside isolated sessions, the rest of the workflow cannot benefit.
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
          A shared stream turns scattered output into durable context. That means what
          happened can still be there later. It means one agent can leave something behind
          for another. It means the human stops being the only thing holding the trail
          together.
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
      'Free proves the model. Paid adds the command surface.',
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
          Free is not a teaser tier. It is enough to make the shared-stream model real.
          You can install the daemon, connect your tool, send application output into the
          stream, inspect what is there, and use that context across sessions.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>query the stream with the core MCP tools</li>
          <li>write notes, findings, and events into the stream</li>
          <li>prove the model without buying first</li>
          <li>use shared context across sessions and agents</li>
        </ul>

        <SectionTitle>What Paid Adds</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Paid adds the command surface. That is where an agent stops only reading what
          happened and starts acting through connected systems in response.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>browser actions and inspection through `debug_act`</li>
          <li>browser target override through `debug_connect`</li>
          <li>screenshots, DOM inspection, storage actions, and viewport changes</li>
        </ul>

        <Callout>
          Start on Free if you want to feel the product first. Go paid when you want the
          stream to become interactive.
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
          MCP is the bridge between your coding tool and Daemon8. You do not need the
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
          . If it does not, use{' '}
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
          Start small. You do not need an SDK migration or a large rollout to prove the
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
          separate choice presented during setup. If you are evaluating the trust model,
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
            ['Your tool cannot see any daemon tools', 'Run daemon8 setup again, then restart or reload the tool that reads MCP config'],
            ['An observation never appears', 'Confirm you sent it to http://localhost:9077/ingest and then query with debug_observe'],
            ['The install flow feels wrong or incomplete', 'Copy the install command from your dashboard again so you are using the account-backed token'],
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
    title: 'Reference',
    navLabel: 'Reference',
    group: 'reference',
    description:
      'Use reference when you already know the job and need the exact surface.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Reference is where the docs become exact. Use it when the model already makes
          sense and you need the precise surface.
        </p>

        <SimpleTable
          headers={['Page', 'Use It When...']}
          rows={[
            ['MCP Tools', 'You want to know which daemon tool to reach for next'],
            ['HTTP Ingest', 'You want the exact local write path from your app into the stream'],
          ]}
        />

        <Callout>
          If you are still learning the product model, go back to{' '}
          <Link to="/docs/$slug" params={{ slug: 'from-logs-to-a-shared-stream' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            From Logs To A Shared Stream
          </Link>
          . If you are wiring up real usage, start with{' '}
          <Link to="/docs/$slug" params={{ slug: 'mcp-tools' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            MCP Tools
          </Link>
          .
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
      'The core daemon tool surface, organized by job.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The fastest way to learn the tool surface is to think in jobs, not in one long
          alphabetical list.
        </p>

        <SimpleTable
          headers={['Tool', 'Use It When...']}
          rows={[
            ['debug_summary', 'You want to know whether the daemon is alive and what it can currently see'],
            ['debug_observe', 'You want to inspect what happened in the stream'],
            ['debug_checkpoint', 'You are about to do something and want to compare before and after'],
            ['debug_ingest', 'You want to write a note, finding, or event into the stream'],
            ['debug_subscribe', 'You want the current session to be alerted when certain observations arrive'],
            ['debug_connections', 'You want to see which apps, browsers, mobile emulators, or other sources are feeding the stream'],
          ]}
        />

        <SectionTitle>Paid Command Surface</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Paid adds the action side. That is where tools such as{' '}
          <code className="font-mono text-d8-text text-[13px]">debug_act</code> and{' '}
          <code className="font-mono text-d8-text text-[13px]">debug_connect</code>{' '}
          live.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Use that surface when an agent needs to navigate a page, inspect the DOM, take
          screenshots, change viewport or storage state, or override which browser target
          the daemon is attached to.
        </p>

        <SectionTitle>Recommended First Calls</SectionTitle>
        <CodeBlock
          code={`1. debug_summary
2. debug_observe
3. debug_checkpoint before a risky step
4. debug_ingest when you need to leave something behind for later`}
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
