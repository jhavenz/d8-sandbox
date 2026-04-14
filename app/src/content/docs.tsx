import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { CopyButton } from '#/components/CopyButton'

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

function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  return (
    <div className="border border-d8-border-bright rounded-[8px] bg-d8-surface-2 overflow-hidden my-5">
      <div className="flex items-center justify-between px-3 py-2 border-b border-d8-border">
        <span className="text-[11px] text-d8-text-muted tracking-[0.05em]" style={{ fontWeight: 500 }}>
          {lang ?? 'text'}
        </span>
        <CopyButton text={code} />
      </div>
      <pre className="p-4 font-mono text-[13px] text-d8-text overflow-x-auto whitespace-pre-wrap break-words">
        {code}
      </pre>
    </div>
  )
}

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
                className="text-left py-2 pr-4 text-d8-text-muted"
                style={{ fontWeight: 500 }}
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
                  className={`py-2 ${index < row.length - 1 ? 'pr-4' : ''} text-d8-text-muted leading-relaxed`}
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
      'The problem Daemon8 is solving and the change in workflow it is designed around.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Most developer tools were built around a simple assumption: the human would
          always be the bridge. The app log lived in one place. The browser console
          lived somewhere else. Device output was separate again. Agent conversations
          were off in another interface. If any of it needed to connect, a person had
          to go gather it and carry it across.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          For a long time that relay work just felt like part of the job. In agentic
          workflows it starts to look wasteful. Agents can read code quickly, but they
          still stall when the traces that matter are scattered across terminals, tabs,
          files, and chat windows.
        </p>

        <SectionTitle>The Core Point</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Daemon8 is not trying to give you more logs. It is trying to replace a bad
          primitive. The better primitive is one readable stream that applications,
          browsers, devices, humans, and agents can all work from together.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          The reason underneath that is simple: time is the asset people never get back.
          If AI is supposed to give people more time, it has to reach the traces humans
          have always had to gather by hand.
        </p>

        <SectionTitle>What Changes</SectionTitle>
        <SimpleTable
          headers={['Old Workflow', 'Daemon8 Workflow']}
          rows={[
            ['A human gathers traces from separate tools', 'Systems and agents read from one shared stream'],
            ['Agent help depends on what the human pastes in', 'Agent help starts from what is already in the stream'],
            ['Handoffs happen in side channels', 'Handoffs can happen inside the same working trace'],
          ]}
        />

        <Callout>
          Daemon8 is actively being built. The docs should carry that with the right
          tone: confident, grounded, useful today, and honest about where the product is
          headed.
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
      'The key mental-model shift behind Daemon8: many disconnected traces become one shared stream.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Most developers are used to thinking in separate boxes:
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>application logs</li>
          <li>browser console output</li>
          <li>network requests</li>
          <li>device logs</li>
          <li>agent chat</li>
          <li>handoff notes</li>
        </ul>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Daemon8 asks you to stop treating those as separate categories. They are all
          traces. They all belong in one shared stream.
        </p>

        <SectionTitle>Why This Matters</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Conventional logging is usually local, tool-specific, and awkward for agents to
          use. Agent conversations are usually treated like something separate from the
          system they are working on. That split is artificial. If a finding changes what
          the next agent should do, it is part of the working trace.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Once everything important can land in one stream, the workflow gets simpler.
          The stream is easier to inspect, easier to search, easier to coordinate
          around, and easier to respond to without constant human translation in the
          middle.
        </p>

        <SectionTitle>What To Hold In Your Head</SectionTitle>
        <SimpleTable
          headers={['Instead Of Thinking', 'Think']}
          rows={[
            ['Many logs in many places', 'One shared stream with many sources'],
            ['Agent chat is separate from system output', 'Agent chat can be part of the same trace'],
            ['Humans relay context between systems', 'The stream becomes the shared context layer'],
          ]}
        />

        <Callout>
          There is a bigger idea underneath this product, but the docs should keep that
          idea restrained. The reader should leave with a cleaner mental model, not with
          the feeling that they just read a manifesto.
        </Callout>
      </>
    ),
  },
  {
    slug: 'free-vs-pro',
    title: 'Free Vs Paid',
    navLabel: 'Free Vs Paid',
    group: 'start-here',
    description:
      'A simple explanation of what Free and paid mean in Daemon8 today.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The pricing story should be simple on first read:
        </p>
        <p className="text-[18px] text-d8-text mt-4" style={{ fontWeight: 500 }}>
          Free or $100/year. Unlimited devices.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          The capability split should be just as simple:
        </p>
        <p className="text-[16px] text-d8-text leading-relaxed mt-2">
          Free lets agents observe the stream. Paid lets agents act through it.
        </p>

        <SectionTitle>Free</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Free should feel complete enough to matter. It gives you the shared-stream
          model itself: install the daemon, connect your AI tool, send observations,
          query the stream, and coordinate through it.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>observe what is flowing through the daemon</li>
          <li>use the core MCP read and query tools</li>
          <li>leave notes or findings in the stream with `debug_ingest`</li>
          <li>let multiple agents work from the same context layer</li>
        </ul>

        <SectionTitle>Paid</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Paid is the command surface. It unlocks acting back through connected systems
          and enables the richer interactive workflows that sit on top of observation.
        </p>
        <ul className="list-disc pl-5 mt-4 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>`debug_act` for browser and device actions</li>
          <li>`debug_connect` for browser target override</li>
          <li>browser control, screenshots, DOM inspection, storage actions, and more</li>
        </ul>

        <Callout>
          Public docs should avoid dropping into device-license jargon. Talk in terms of
          Free, paid, account, plan, and entitlement unless a later technical reference
          page truly needs lower-level implementation detail.
        </Callout>
      </>
    ),
  },
  {
    slug: 'quickstart',
    title: 'Quickstart',
    navLabel: 'Quickstart',
    group: 'start-here',
    description: 'The shortest path from zero to a working Daemon8 setup.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Quickstart is where the opening ideas turn into something concrete. This is
          the shortest useful loop: install Daemon8, connect one AI tool, send one
          observation, and ask your agent to read it back.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          If the earlier pages explained why the shared stream matters, this page is the
          first proof that it works in practice.
        </p>

        <SectionTitle>1. Install Daemon8</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Use the install command from your dashboard. The exact command is tied to your
          account-backed install flow.
        </p>
        <CodeBlock code={`curl -fsSL https://daemon8.ai/install/YOUR_KEY | sh`} lang="bash" />

        <SectionTitle>2. Connect Your AI Tool</SectionTitle>
        <CodeBlock code={`daemon8 setup`} lang="bash" />
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          This writes MCP configuration for supported tools such as Claude Code and
          Cursor.
        </p>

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
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          A simple prompt is enough:
        </p>
        <CodeBlock
          code={`Use debug_summary first, then call debug_observe and tell me whether you can see the quickstart observation.`}
          lang="text"
        />

        <SectionTitle>What Just Happened?</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Your app sent data to the daemon. The daemon normalized and stored it. Your
          agent then queried that stored stream through MCP. That is the basic loop the
          rest of the docs build on.
        </p>

        <Callout>
          The point of Quickstart is not just to get a daemon running. It is to let you
          feel the loop once: something writes to the stream, and your agent can work
          from it immediately.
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
      'Task-based guides for installing, using, and understanding Daemon8 in real workflows.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The User Guide is where the docs become practical. Start Here explains the
          shift. The User Guide is where that shift turns into repeatable day-to-day
          work.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Once you understand the shared-stream model, the next question is usually not
          theoretical. It is something more direct: how do I wire this into the tool I
          already use, the app I already run, or the agent workflow I already have?
        </p>

        <SectionTitle>What Belongs Here</SectionTitle>
        <ul className="list-disc pl-5 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>install and first run</li>
          <li>connect your AI tool</li>
          <li>send application telemetry</li>
          <li>work with browser and device observations</li>
          <li>coordinate across multiple agents</li>
          <li>understand telemetry and privacy</li>
          <li>manage your account, plan, and dashboard</li>
          <li>troubleshoot common problems</li>
        </ul>

        <SectionTitle>How These Pages Should Feel</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Practical pages should start from the user’s job, not from internal
          architecture. Show the smallest useful example first. Explain what happened
          second. Put reference detail lower on the page instead of front-loading it.
        </p>

        <SectionTitle>Start With These Pages</SectionTitle>
        <SimpleTable
          headers={['If You Need To...', 'Start Here']}
          rows={[
            ['Connect Daemon8 to your coding tool', 'Connect Your AI Tool'],
            ['Send one observation from your app', 'Send Application Telemetry'],
            ['Let more than one agent work from the same trace', 'Multi-Agent Coordination'],
            ['Understand trust and data collection', 'Telemetry And Privacy'],
          ]}
        />

        <Callout>
          Start with{' '}
          <Link to="/docs/$slug" params={{ slug: 'connect-your-ai-tool' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Connect Your AI Tool
          </Link>
          {' '}if you want the quickest next step after Quickstart. Use{' '}
          <Link to="/docs/$slug" params={{ slug: 'telemetry-and-privacy' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Telemetry And Privacy
          </Link>
          {' '}when you want the trust model explained precisely.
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
      'Use the setup command to write MCP configuration so your coding tool can see the daemon.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Once Daemon8 is installed, the next practical step is simple: make your tool
          aware of it. In most cases that means running one setup command so the daemon
          can write the MCP configuration your editor or coding tool expects.
        </p>

        <SectionTitle>The Smallest Useful Step</SectionTitle>
        <CodeBlock code={`daemon8 setup`} lang="bash" />
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          In the current app copy and quickstart flow, this is the setup path used for
          tools such as Claude Code, Cursor, and Windsurf.
        </p>

        <SectionTitle>What Setup Does</SectionTitle>
        <SimpleTable
          headers={['Step', 'What Happens']}
          rows={[
            ['Find the right config location', 'The daemon uses the correct platform path instead of making you edit it by hand'],
            ['Write MCP config', 'Your tool gets the daemon endpoint and tool registration it needs'],
            ['Preserve the account-backed install flow', 'Setup continues from the install token already tied to your account'],
          ]}
        />

        <SectionTitle>What To Expect Afterward</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          After setup, your agent should be able to see the daemon tool surface. The
          fastest check is to ask it to call <code className="font-mono text-d8-text text-[13px]">debug_summary</code>{' '}
          first, then <code className="font-mono text-d8-text text-[13px]">debug_observe</code>.
        </p>
        <CodeBlock
          code={`Use debug_summary first, then call debug_observe and tell me what the daemon can currently see.`}
          lang="text"
        />

        <Callout>
          If your tool still cannot see the daemon after setup, jump to{' '}
          <Link to="/docs/$slug" params={{ slug: 'troubleshooting' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Troubleshooting
          </Link>
          . If setup works, the next useful step is usually{' '}
          <Link to="/docs/$slug" params={{ slug: 'send-application-telemetry' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Send Application Telemetry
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
      'Send one observation into the daemon over HTTP, then confirm that your agent can read it.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Start small. You do not need an SDK rollout to prove the loop works. One HTTP
          call is enough to put a trace into the stream and confirm that your agent can
          work from it.
        </p>

        <SectionTitle>The Smallest Useful Example</SectionTitle>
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

        <SectionTitle>What Fields Matter Most</SectionTitle>
        <SimpleTable
          headers={['Field', 'Why It Matters']}
          rows={[
            ['kind', 'Tells the daemon what sort of observation this is'],
            ['app', 'Gives you a stable source name to filter on later'],
            ['severity', 'Helps agents and humans prioritize what they are looking at'],
            ['data', 'Carries the actual message or structured detail'],
          ]}
        />

        <SectionTitle>Read It Back</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          After writing the observation, ask your agent to inspect the stream instead of
          pasting the result around manually.
        </p>
        <CodeBlock
          code={`Use debug_observe and tell me whether you can see the "payment attempt started" observation from app "checkout".`}
          lang="text"
        />

        <SectionTitle>What Just Happened?</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Your app wrote one event to the local daemon on port 9077. The daemon stored
          it as part of the shared stream. Your agent then read that stream through MCP.
          That is the practical unit the rest of the product builds on.
        </p>

        <Callout>
          If you want the exact request shape and endpoint details, continue to{' '}
          <Link to="/docs/$slug" params={{ slug: 'http-ingest' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            HTTP Ingest
          </Link>
          . If you want to use the stream for more than one agent, continue to{' '}
          <Link to="/docs/$slug" params={{ slug: 'multi-agent-coordination' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Multi-Agent Coordination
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
      'Use the stream as shared context so one agent can leave traces another agent can pick up later.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Multi-agent coordination only feels magical when the context is hidden. Once
          the stream is visible, the pattern is straightforward: one agent leaves a
          trace, another agent reads it, and a human does not have to relay the same
          finding twice.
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
          Then have another agent call <code className="font-mono text-d8-text text-[13px]">debug_observe</code>{' '}
          with the same app name or message fragment.
        </p>

        <SectionTitle>Why This Works</SectionTitle>
        <SimpleTable
          headers={['Old Handoff', 'Shared-Stream Handoff']}
          rows={[
            ['Copy a finding into chat or a note', 'Write the finding directly into the stream'],
            ['Hope the next agent sees the right paste', 'Query the same shared trace later'],
            ['Human stays in the middle', 'Human only steps in when judgment is actually needed'],
          ]}
        />

        <SectionTitle>Keep It Grounded</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The point is not to dramatize multi-agent work. The point is to remove relay
          work. If the stream already contains the observation, the next agent should be
          able to continue from there.
        </p>

        <Callout>
          If you want the exact tools behind this pattern, go to{' '}
          <Link to="/docs/$slug" params={{ slug: 'mcp-tools' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            MCP Tools
          </Link>
          . If the observation never shows up, go to{' '}
          <Link to="/docs/$slug" params={{ slug: 'troubleshooting' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Troubleshooting
          </Link>
          .
        </Callout>
      </>
    ),
  },
  {
    slug: 'telemetry-and-privacy',
    title: 'Telemetry And Privacy',
    navLabel: 'Telemetry And Privacy',
    group: 'user-guide',
    description:
      'What Daemon8 collects, what is optional, and how the product explains those choices to users.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          This page needs to be exact. Daemon8 currently has two telemetry layers, and
          the docs should never blur them together or soften the distinction between
          them.
        </p>

        <SectionTitle>Baseline Telemetry</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          During the periodic verify flow, Daemon8 sends a baseline set of operational
          attributes. In the current implementation, setup explains this as anonymous
          analytics collected on every 8-hour verify ping.
        </p>
        <SimpleTable
          headers={['Baseline Field', 'Why It Exists']}
          rows={[
            ['OS', 'Basic product and support context'],
            ['Environment', 'Understand where Daemon8 is running'],
            ['Daemon version', 'Track product health across versions'],
            ['Machine ID', 'Tie verify activity to a stable install identity'],
          ]}
        />
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          This baseline layer is not optional when the verify flow is running. It is part
          of how the product understands health, support context, and operational usage.
          The docs should say that plainly.
        </p>

        <SectionTitle>Extended Telemetry</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Extended telemetry is opt-in during setup. The current setup prompt describes
          this as richer usage data such as tool call counts, active sources, and
          approximate location derived from IP.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          The distinction is straightforward: baseline verify attributes are part of the
          product’s verify behavior. Extended telemetry is a clear choice presented to
          the user during setup.
        </p>

        <SectionTitle>What Daemon8 Is Not Doing</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          The docs should also say what matters to users: this is not a hand-wave toward
          some opaque analytics system. The public explanation should stay direct,
          specific, and calm. Precision is what makes the page trustworthy.
        </p>

        <Callout>
          Daemon8 is actively being built, and support, feedback, and sharing genuinely
          help. That context belongs here as a supporting note, not as an excuse for
          vague telemetry language.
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
      'Common first-run problems and the shortest path to confirming where the loop is broken.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Most first-run failures come from one of a few simple breaks in the loop:
          the daemon is not running, the tool was not connected cleanly, or the
          observation never made it into the stream.
        </p>

        <SectionTitle>Start With The Simplest Check</SectionTitle>
        <CodeBlock
          code={`Ask your agent to call debug_summary first. If that fails, the tool is not seeing the daemon yet.`}
          lang="text"
        />

        <SectionTitle>Common Problems</SectionTitle>
        <SimpleTable
          headers={['Problem', 'What To Check First']}
          rows={[
            ['The agent cannot see any daemon tools', 'Run daemon8 setup again, then restart or reload the tool that reads MCP config'],
            ['An observation never appears', 'Confirm you sent it to http://localhost:9077/ingest and then query with debug_observe'],
            ['Install flow feels wrong or incomplete', 'Copy the install command from your dashboard again so you are using the account-backed token'],
            ['You are unsure whether the daemon is alive', 'Use debug_summary before trying more specific tool calls'],
          ]}
        />

        <SectionTitle>Where To Go Next</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Use{' '}
          <Link to="/docs/$slug" params={{ slug: 'connect-your-ai-tool' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Connect Your AI Tool
          </Link>
          {' '}if the MCP tool surface is missing. Use{' '}
          <Link to="/docs/$slug" params={{ slug: 'send-application-telemetry' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Send Application Telemetry
          </Link>
          {' '}if the stream itself is the problem. Use{' '}
          <Link to="/docs/$slug" params={{ slug: 'telemetry-and-privacy' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Telemetry And Privacy
          </Link>
          {' '}if the question is about trust or product behavior rather than setup.
        </p>
      </>
    ),
  },
  {
    slug: 'reference',
    title: 'Reference',
    navLabel: 'Reference',
    group: 'reference',
    description:
      'Exact technical reference for the Daemon8 tool surface, HTTP endpoints, schemas, and config.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Reference pages should stay low-drama. This is where the docs become factual,
          structured, and precise.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          The right time to be here is after the model already makes sense. Reference is
          where you confirm the exact shape of the surface, not where you first try to
          discover the story.
        </p>

        <SectionTitle>Reference Areas</SectionTitle>
        <ul className="list-disc pl-5 space-y-1 text-[15px] text-d8-text-muted leading-relaxed">
          <li>MCP tools</li>
          <li>HTTP endpoints</li>
          <li>observation fields and schemas</li>
          <li>configuration</li>
          <li>browser action surface</li>
          <li>SDK overview</li>
          <li>plan, entitlement, and runtime status behavior</li>
        </ul>

        <SectionTitle>Current Surface At A Glance</SectionTitle>
        <SimpleTable
          headers={['Area', 'Current Purpose']}
          rows={[
            ['Core MCP tools', 'Observe, summarize, checkpoint, ingest, subscribe, and inspect connections'],
            ['HTTP ingest', 'Send structured observations into the daemon on localhost:9077'],
            ['Command surface', 'Paid actions such as browser control and inspection'],
          ]}
        />

        <SectionTitle>How To Read Reference Pages</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Lead with the exact shape. Use tables when they clarify. Keep terminology aligned
          with the implementation. If a detail is uncertain or still in motion, that is a
          cue to tighten the implementation or defer the claim, not to hand-wave it in the
          docs.
        </p>

        <Callout>
          Start with{' '}
          <Link to="/docs/$slug" params={{ slug: 'mcp-tools' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            MCP Tools
          </Link>
          {' '}for the read/query surface, then{' '}
          <Link to="/docs/$slug" params={{ slug: 'http-ingest' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            HTTP Ingest
          </Link>
          {' '}for the write path from your app into the daemon.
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
      'The core daemon tool surface, organized by when you reach for each tool.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Start reference with intent, not alphabet soup. The quickest way to learn the
          MCP surface is to ask what job you are trying to do.
        </p>

        <SectionTitle>Core Read And Query Tools</SectionTitle>
        <SimpleTable
          headers={['Tool', 'When To Use It']}
          rows={[
            ['debug_summary', 'You want to know whether the daemon is alive and what it can currently see'],
            ['debug_observe', 'You want to inspect what happened in the stream'],
            ['debug_checkpoint', 'You are about to do something and want to compare before/after'],
            ['debug_ingest', 'You want to write a note, finding, or event into the stream'],
            ['debug_subscribe', 'You want the current session to be alerted when certain observations arrive'],
            ['debug_connections', 'You want to see which apps, browsers, or devices are feeding the stream'],
          ]}
        />

        <SectionTitle>Command Surface</SectionTitle>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Paid adds the action side of the tool surface. In the current model, that is
          where tools such as{' '}
          <code className="font-mono text-d8-text text-[13px]">debug_act</code> and{' '}
          <code className="font-mono text-d8-text text-[13px]">debug_connect</code> live.
        </p>
        <p className="text-[15px] text-d8-text-muted leading-relaxed mt-4">
          Those tools matter when an agent needs to navigate a page, inspect the DOM,
          take screenshots, change viewport or storage state, or override which browser
          target the daemon talks to.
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
      'The local HTTP write path for sending structured observations into the daemon.',
    body: (
      <>
        <p className="text-[15px] text-d8-text-muted leading-relaxed">
          Use HTTP ingest when you want your app to write directly into the shared
          stream over localhost.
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
          Once the daemon accepts the payload, the observation becomes available to
          `debug_observe` and the rest of the shared-stream workflow.
        </p>
      </>
    ),
  },
]

export const DOCS_PAGE_BY_SLUG = Object.fromEntries(
  DOCS_PAGES.map((page) => [page.slug, page]),
) as Record<string, DocsPage>
