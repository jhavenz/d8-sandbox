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

        <Callout>
          Start with{' '}
          <Link to="/docs/$slug" params={{ slug: 'telemetry-and-privacy' }} className="text-d8-primary hover:opacity-80 transition-opacity">
            Telemetry and Privacy
          </Link>
          {' '}if you want the trust model explained precisely. The rest of the User
          Guide can expand from that same practical standard in later passes.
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
      </>
    ),
  },
]

export const DOCS_PAGE_BY_SLUG = Object.fromEntries(
  DOCS_PAGES.map((page) => [page.slug, page]),
) as Record<string, DocsPage>
