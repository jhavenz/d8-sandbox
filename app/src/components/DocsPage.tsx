import { useState } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { Wordmark } from './Wordmark'
import { CopyButton } from './CopyButton'
import { Menu, X, ChevronLeft, ChevronRight } from 'lucide-react'

const sections = [
  { id: 'getting-started', label: 'Getting Started' },
  { id: 'mcp-tools', label: 'MCP Tools Reference' },
  { id: 'telemetry', label: 'Application Telemetry' },
  { id: 'browser', label: 'Pro: Browser' },
  { id: 'devices', label: 'Pro: Devices' },
  { id: 'multi-agent', label: 'Multi-Agent Coordination' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
]

function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  return (
    <div className="border border-d8-border-bright rounded-[8px] bg-d8-surface-2 overflow-hidden my-4">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-d8-border">
        {lang && (
          <span className="text-[11px] text-d8-text-muted tracking-[0.05em]" style={{ fontWeight: 500 }}>
            {lang}
          </span>
        )}
        <CopyButton text={code} />
      </div>
      <pre className="p-4 font-mono text-[13px] text-d8-text overflow-x-auto whitespace-pre">
        {code}
      </pre>
    </div>
  )
}

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-d8-primary bg-d8-surface-1 px-4 py-3 my-4 rounded-r-[4px]">
      <p className="text-[14px] text-d8-text-muted">{children}</p>
    </div>
  )
}

function GettingStartedContent() {
  return (
    <>
      <h1 className="text-[28px] md:text-[36px] text-d8-text tracking-[-0.02em] mb-2">Getting Started</h1>
      <p className="text-[16px] text-d8-text-muted mb-8">
        Daemon8 gives your AI coding agents structured access to your running applications, browsers, and devices.
      </p>
      <h3 className="text-d8-text mb-2">Sign Up</h3>
      <p className="text-[15px] text-d8-text-muted mb-6">
        Create a free account at{' '}
        <Link to="/start" className="text-d8-primary hover:opacity-80 transition-opacity">daemon8.ai/start</Link>.
        Sign up with Google or email. After verifying your email, visit your{' '}
        <Link to="/dashboard" className="text-d8-primary hover:opacity-80 transition-opacity">dashboard</Link>{' '}
        to get your install command.
      </p>
      <h3 className="text-d8-text mb-2">Install</h3>
      <p className="text-[15px] text-d8-text-muted mb-2">
        After verifying your email, visit your dashboard to copy your unique install command:
      </p>
      <CodeBlock code="curl -fsSL https://daemon8.ai/install/01JQVKR8... | sh" lang="bash" />
      <p className="text-[15px] text-d8-text-muted mb-6">
        The ULID in the URL ties the install to your verified account. The installer detects your platform, downloads the binary, and registers it as a system service.
      </p>
      <h3 className="text-d8-text mb-2">Connect Your AI Tools</h3>
      <CodeBlock code="daemon8 setup" lang="bash" />
      <p className="text-[15px] text-d8-text-muted mb-6">
        Writes MCP configuration for Claude Code, Cursor, and Windsurf.
      </p>
      <h3 className="text-d8-text mb-2">Verify It's Working</h3>
      <p className="text-[15px] text-d8-text-muted mb-4">
        Ask your AI agent: &ldquo;Use debug_summary to check the daemon status.&rdquo;
      </p>
      <Callout>Your install command is available anytime in your dashboard at daemon8.ai/dashboard.</Callout>
    </>
  )
}

function MCPToolsContent() {
  return (
    <>
      <h1 className="text-[28px] md:text-[36px] text-d8-text tracking-[-0.02em] mb-2">MCP Tools</h1>
      <p className="text-[16px] text-d8-text-muted mb-8">Complete reference for all MCP tools available to your AI agents.</p>
      <h3 className="text-d8-text mb-3">Free Tools</h3>
      <div className="overflow-x-auto mb-8">
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-d8-border">
              <th className="text-left py-2 pr-4 text-d8-text-muted" style={{ fontWeight: 500 }}>Tool</th>
              <th className="text-left py-2 text-d8-text-muted" style={{ fontWeight: 500 }}>Purpose</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['debug_summary', 'Daemon status, connections, observation count'],
              ['debug_observe', 'Query observations (filters, checkpoints)'],
              ['debug_ingest', 'Post observation to stream'],
              ['debug_checkpoint', 'Create named checkpoint'],
              ['debug_subscribe', 'Watch for patterns'],
              ['debug_connections', 'List active connections'],
            ].map(([tool, desc]) => (
              <tr key={tool} className="border-b border-d8-border/50">
                <td className="py-2 pr-4 font-mono text-d8-primary/70 text-[13px]">{tool}</td>
                <td className="py-2 text-d8-text-muted">{desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="text-d8-text mb-3">Pro Tools</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-d8-border">
              <th className="text-left py-2 pr-4 text-d8-text-muted" style={{ fontWeight: 500 }}>Tool</th>
              <th className="text-left py-2 text-d8-text-muted" style={{ fontWeight: 500 }}>Purpose</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['debug_act', 'eval_js, screenshot, inject_css, inspect_dom'],
              ['debug_connect', 'Connect to browser or device'],
            ].map(([tool, desc]) => (
              <tr key={tool} className="border-b border-d8-border/50">
                <td className="py-2 pr-4 font-mono text-d8-primary/70 text-[13px]">{tool}</td>
                <td className="py-2 text-d8-text-muted">{desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Callout>Pro tools return auth error without valid license.</Callout>
    </>
  )
}

function TelemetryContent() {
  return (
    <>
      <h1 className="text-[28px] md:text-[36px] text-d8-text tracking-[-0.02em] mb-2">Application Telemetry</h1>
      <p className="text-[16px] text-d8-text-muted mb-8">Send observations via HTTP POST. Any language, any framework.</p>
      <h3 className="text-d8-text mb-2">Endpoint</h3>
      <p className="font-mono text-[14px] text-d8-primary mb-6">POST http://localhost:9077/ingest</p>
      <h3 className="text-d8-text mb-2">Payload</h3>
      <CodeBlock
        lang="json"
        code={`{
  "type": "error",
  "origin": "app:checkout",
  "severity": "error",
  "message": "Payment processing failed",
  "metadata": {
    "endpoint": "/api/cart",
    "status": 500
  }
}`}
      />
      <h3 className="text-d8-text mb-3">Fields</h3>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-d8-border">
              <th className="text-left py-2 pr-4 text-d8-text-muted" style={{ fontWeight: 500 }}>Field</th>
              <th className="text-left py-2 pr-4 text-d8-text-muted" style={{ fontWeight: 500 }}>Required</th>
              <th className="text-left py-2 text-d8-text-muted" style={{ fontWeight: 500 }}>Description</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['type', 'Yes', 'log, metric, error, custom'],
              ['origin', 'Yes', 'Source ID (e.g., app:checkout)'],
              ['severity', 'No', 'info, warn, error'],
              ['message', 'Yes', 'Human-readable description'],
              ['metadata', 'No', 'Arbitrary JSON'],
            ].map(([f, r, d]) => (
              <tr key={f} className="border-b border-d8-border/50">
                <td className="py-2 pr-4 font-mono text-d8-text text-[13px]">{f}</td>
                <td className="py-2 pr-4 text-d8-text-muted">{r}</td>
                <td className="py-2 text-d8-text-muted">{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="text-d8-text mb-2">Example (curl)</h3>
      <CodeBlock
        lang="bash"
        code={`curl -X POST http://localhost:9077/ingest \\
  -H "Content-Type: application/json" \\
  -d '{"type":"error","origin":"app:checkout","message":"Cart failed"}'`}
      />
    </>
  )
}

function MultiAgentContent() {
  return (
    <>
      <h1 className="text-[28px] md:text-[36px] text-d8-text tracking-[-0.02em] mb-2">Multi-Agent Coordination</h1>
      <p className="text-[16px] text-d8-text-muted mb-8">
        Multiple agents share a single observation stream. Any agent reads what another posted.
      </p>
      <h3 className="text-d8-text mb-3">How It Works</h3>
      <ol className="list-decimal list-inside space-y-2 text-[15px] text-d8-text-muted mb-6">
        <li>Agent A posts a finding via debug_ingest</li>
        <li>Agent B calls debug_observe and sees it</li>
        <li>Agent B acts without human intervention</li>
      </ol>
      <h3 className="text-d8-text mb-3">Best Practices</h3>
      <ul className="list-disc list-inside space-y-1 text-[15px] text-d8-text-muted">
        <li>Descriptive origins: agent:claude, agent:cursor</li>
        <li>Post findings, not just status</li>
        <li>Use checkpoints to see only new entries</li>
      </ul>
    </>
  )
}

function DefaultContent() {
  return (
    <div className="text-center py-16">
      <p className="text-d8-text-muted">Select a topic from the sidebar.</p>
    </div>
  )
}

const contentMap: Record<string, () => React.JSX.Element> = {
  'getting-started': GettingStartedContent,
  'mcp-tools': MCPToolsContent,
  'telemetry': TelemetryContent,
  'multi-agent': MultiAgentContent,
}

export function DocsPage() {
  const params = useParams({ strict: false })
  const slug = (params as { slug?: string }).slug
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const activeSlug = slug || 'getting-started'
  const activeIdx = sections.findIndex((s) => s.id === activeSlug)
  const Content = contentMap[activeSlug] || DefaultContent
  const prev = activeIdx > 0 ? sections[activeIdx - 1] : null
  const next = activeIdx < sections.length - 1 ? sections[activeIdx + 1] : null

  return (
    <div className="min-h-screen">
      <header className="border-b border-d8-border h-16 flex items-center px-4 sticky top-0 bg-d8-bg/95 backdrop-blur-[4px] z-40">
        <div className="mx-auto max-w-[960px] w-full flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden text-d8-text-muted"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to="/">
              <Wordmark size="sm" />
            </Link>
          </div>
          <Link to="/" className="text-[13px] text-d8-text-muted hover:text-d8-text transition-colors duration-200">
            &larr; Back
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[960px] flex">
        <aside
          className={`${sidebarOpen ? 'block' : 'hidden'} md:block w-[220px] shrink-0 border-r border-d8-border p-4 sticky top-16 h-[calc(100vh-64px)] overflow-y-auto`}
        >
          <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-3" style={{ fontWeight: 500 }}>
            DOCUMENTATION
          </p>
          <nav className="space-y-1">
            {sections.map((s) => (
              <Link
                key={s.id}
                to="/docs/$slug"
                params={{ slug: s.id }}
                onClick={() => setSidebarOpen(false)}
                className={`block px-3 py-1.5 rounded-[4px] text-[13px] transition-colors duration-200 ${
                  activeSlug === s.id ? 'bg-d8-surface-2 text-d8-primary' : 'text-d8-text-muted hover:text-d8-text'
                }`}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        </aside>

        <main className="flex-1 min-w-0 px-4 md:px-8 py-8">
          <p className="text-[12px] text-d8-text-muted mb-6">
            <Link to="/docs" className="hover:text-d8-text transition-colors duration-200">
              Docs
            </Link>
            <span className="mx-1.5">/</span>
            <span>{sections.find((s) => s.id === activeSlug)?.label}</span>
          </p>

          <Content />

          <div className="flex items-center justify-between mt-12 pt-6 border-t border-d8-border">
            {prev ? (
              <Link
                to="/docs/$slug"
                params={{ slug: prev.id }}
                className="flex items-center gap-1 text-[13px] text-d8-text-muted hover:text-d8-text transition-colors duration-200"
              >
                <ChevronLeft size={14} /> {prev.label}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                to="/docs/$slug"
                params={{ slug: next.id }}
                className="flex items-center gap-1 text-[13px] text-d8-text-muted hover:text-d8-text transition-colors duration-200"
              >
                {next.label} <ChevronRight size={14} />
              </Link>
            ) : (
              <span />
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
