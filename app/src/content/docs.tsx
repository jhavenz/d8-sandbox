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
    <h2 className="text-[18px] md:text-[22px] text-d8-text tracking-[-0.02em] mt-10 mb-3">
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
          <tr className="border-b border-d8-border">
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
      'Start with the problem: logs, output, and context are scattered across too many places.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Most developers already know the feeling: logs are everywhere. One service
          writes to stdout, another writes to a file you forgot existed, the browser has
          its own console, the mobile emulator is showing something different, and the
          agent helping you is working from only the fragments you happened to paste in.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          For years that mess was treated as normal. You were expected to know where the
          useful output lived, hunt it down, and carry it from place to place. The human
          became the relay layer between systems that could not share context on their
          own.
        </p>

        <SectionTitle>The Real Problem</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          This is no longer just a logging problem. Modern work produces context in many
          forms: app output, service activity, browser state, mobile emulator or Android
          output, agent findings, and conversation history. Most of it is isolated. Much
          of it disappears as soon as the session ends.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          That isolation slows everything down. An agent can read code quickly, but it
          still needs the human to bridge the runtime facts. Another agent might have
          already found the answer, but that answer lives in a separate conversation no
          one else can query.
        </p>

        <SectionTitle>Why Revisit This Now</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Daemon8 starts from a first-principles question: what if the output of
          programs, apps, services, and conversations was treated as one category of
          useful system context instead of a pile of separate logs? If that context had a
          conventional place to live, it could become durable, transparent, and
          queryable instead of trapped in side channels.
        </p>

        <SimpleTable
          headers={['What Usually Happens', 'What It Costs']}
          rows={[
            ['You hunt through terminals, files, tabs, and chat threads', 'Time disappears into relay work'],
            ['Agents only know what you manually paste to them', 'Their help starts late and loses context'],
            ['Useful findings die with the session that produced them', 'The next person or agent starts over'],
          ]}
        />

        <Callout>
          Daemon8 is actively being built by a small independent team. The product is
          ambitious, but the docs stay grounded in what you can do with it today.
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
      'Move from the familiar idea of logs toward a broader model: one shared stream of observations.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Start with the familiar word: logs. That is how most people first feel the
          pain. Logs are split across tools, services, machines, and sessions. Some are
          obvious. Some are hidden. Some are not even called logs, even though they are
          telling you something important about what just happened.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Daemon8 does not stop at centralizing logs. It widens the category. Browser
          output, network state, mobile emulator or Android output, agent findings,
          human notes, and service activity are all forms of observation. They are all
          part of the same debugging and coordination story.
        </p>

        <SectionTitle>The Shift</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Once you stop treating those things as separate worlds, the right primitive
          changes. You do not really want ten better log viewers. You want one shared
          stream where useful observations can be written, stored, searched, filtered,
          and revisited later.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          That is also why agent conversations matter here. Agents are already producing
          work in isolation: findings, plans, failures, handoffs, and partial answers.
          When that context is trapped inside separate sessions, the rest of the system
          cannot benefit from it. Daemon8 treats that as the same underlying problem.
        </p>

        <SimpleTable
          headers={['Old Model', 'Shared-Stream Model']}
          rows={[
            ['Logs live in separate tools', 'Observations from many sources land in one stream'],
            ['Conversation is separate from system output', 'Useful findings can live alongside runtime facts'],
            ['Humans move context from place to place', 'Systems and agents can query the same durable context'],
          ]}
        />

        <SectionTitle>What The Stream Changes</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          A shared stream is more than a convenience. It turns scattered output into a
          durable context layer. That makes it possible to query what happened, leave
          something behind for later, and let more than one agent or human work from the
          same trail without starting over.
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
      'The product model in one sentence: Free lets you query the stream, paid lets you command through it.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Keep the model simple:
        </p>
        <p className="text-[18px] text-d8-text mt-4" style={{ fontWeight: 500 }}>
          Free or $100/year. Unlimited devices.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Keep the capability split just as simple:
        </p>
        <p className="text-[16px] text-d8-text leading-relaxed mt-2">
          Free lets you query and observe the stream. Paid lets you command and act
          through it.
        </p>

        <SectionTitle>What Free Gives You</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Free is enough to make the shared-stream model real. You can install the
          daemon, connect your AI tool, send output into the stream, query what is
          already there, and let multiple agents work from the same context.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>inspect what the daemon can currently see</li>
          <li>query observations with the core MCP tools</li>
          <li>write notes, findings, and events into the stream</li>
          <li>use the stream as shared context across sessions and agents</li>
        </ul>

        <SectionTitle>What Paid Adds</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Paid adds the command surface. That is where the stream stops being read-only
          and starts becoming interactive. An agent can not only inspect what happened,
          but act through connected systems in response.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>browser actions and inspection through `debug_act`</li>
          <li>browser target override through `debug_connect`</li>
          <li>screenshots, DOM inspection, storage actions, viewport changes, and related control flows</li>
        </ul>

        <Callout>
          If you only need to prove the model, start on Free. The quickest way to feel
          the product is to write one observation, query it back, and then decide whether
          you need the command surface.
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
      'Install Daemon8, connect one tool, send one observation, and confirm the loop works.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          This page is the first proof. The goal is not to understand everything. The
          goal is to watch one piece of output enter the stream and then see your tool
          read it back.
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
          durable observation in the shared stream. Your tool then queried that stream
          through MCP. That is the basic loop: something writes, something reads, and the
          context no longer depends on copy-paste.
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
      'Use these guides when you want to put the shared-stream model to work in a real setup.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Start Here explains the model. The User Guide is where you put it to work.
          These pages focus on the practical loop: connect a tool, send useful output,
          share context across sessions, and recover quickly when the setup is not
          behaving the way you expect.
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
          Once Daemon8 is installed, your next job is to let your coding tool see it.
          In practice that means one setup step: write the MCP configuration your tool
          expects so it can discover the daemon and its tools.
        </p>

        <SectionTitle>The Command</SectionTitle>
        <CodeBlock code={`daemon8 setup`} lang="bash" />

        <SectionTitle>What MCP Means Here</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          MCP is the bridge between your coding tool and Daemon8. You do not need to
          memorize the protocol. The important part is simple: setup gives your tool the
          configuration it needs so the daemon can appear as a usable tool surface inside
          that environment.
        </p>

        <SectionTitle>What Setup Does</SectionTitle>
        <SimpleTable
          headers={['Step', 'Result']}
          rows={[
            ['Find the right config location', 'Daemon8 writes to the place your tool already expects'],
            ['Register the daemon tool surface', 'Your tool can discover the MCP server and its tools'],
            ['Preserve the install flow tied to your account', 'Setup continues from the install token you already used'],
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
          If setup works, the next useful step is usually{' '}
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
      'Write one event into the stream over HTTP and confirm that your tool can query it back.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Start with one event. You do not need an SDK migration or a major rollout to
          prove the model. One small write is enough to show how application output turns
          into shared context.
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
          This is where `logs` starts to widen into `observations`. The moment your app
          writes into the stream, that output stops being trapped inside one local
          surface. It becomes durable context that your tool, your agent, and later
          sessions can query.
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
      'Use the stream as shared context so one agent can leave work behind for another to pick up.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Agents already work in isolation by default. One session finds something
          useful, another session starts later with no access to that trail, and the
          human ends up restating the same context again. Daemon8 is meant to reduce that
          repetition by giving those findings a shared place to live.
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
          unnecessary relay work. If the system can keep the context available, the human
          can spend more time on judgment and less time on repetition.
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
          Daemon8 currently has two telemetry layers. They are different, and it is
          important to keep them separate.
        </p>

        <SectionTitle>Baseline Telemetry</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          During the periodic verify flow, Daemon8 sends a baseline set of operational
          attributes. Setup describes this as anonymous analytics collected on the 8-hour
          verify ping.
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
          This baseline layer is part of the verify behavior and is not optional when the
          verify flow is running.
        </p>

        <SectionTitle>Extended Telemetry</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Extended telemetry is opt-in during setup. The current setup flow describes it
          as richer usage data such as tool call counts, active sources, and approximate
          location derived from IP.
        </p>

        <SectionTitle>How To Read This</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The distinction is straightforward: baseline verify attributes are part of how
          Daemon8 validates and understands the running install. Extended telemetry is a
          separate choice presented during setup. If you want to evaluate the trust model,
          read those two layers separately.
        </p>

        <Callout>
          Daemon8 is actively being built, and support, feedback, and sharing do help.
          That does not change the need for precise telemetry language. This page is meant
          to stay direct.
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
      'Check the basic loop first: daemon running, tool connected, observation written, observation readable.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Most first-run problems come from one simple break in the loop: the daemon is
          not running, the tool never connected to it, or the observation never made it
          into the stream.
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
            ['You are not sure the daemon is alive', 'Use debug_summary before trying more specific calls'],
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
      'Use the reference section for exact tool and endpoint details after the model already makes sense.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Reference is where the docs become exact. Use it when you already know what you
          are trying to do and need the precise surface.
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
      'The core daemon tool surface, organized by the job you are trying to do.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The fastest way to learn the tool surface is to think in jobs, not in a long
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
          Use HTTP ingest when you want your app, service, or script to write directly
          into the local stream over localhost.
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
