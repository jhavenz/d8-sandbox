import { useState } from 'react'
import { CopyButton } from './CopyButton'
import { HighlightedCodeBlock } from './HighlightedCodeBlock'

const MCP_STANDARD = `{
  "mcpServers": {
    "daemon8": {
      "type": "http",
      "url": "http://localhost:9077/mcp"
    }
  }
}`

const MCP_DEV_CHANNEL = `{
  "mcpServers": {
    "daemon8": {
      "type": "http",
      "url": "http://localhost:9077/mcp"
    },
    "daemon8-channel": {
      "command": "daemon8",
      "args": ["channel"]
    }
  }
}`

export function McpConfigTabs() {
  const [tab, setTab] = useState<'mcp' | 'channel'>('mcp')
  const code = tab === 'mcp' ? MCP_STANDARD : MCP_DEV_CHANNEL

  return (
    <div className="relative border border-d8-border-bright rounded-[10px] bg-d8-surface-2 overflow-hidden my-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
      <div className="flex items-center justify-between px-3 py-2 border-b border-d8-border bg-d8-surface-1/80">
        <div className="flex gap-1">
          {(['mcp', 'channel'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-2.5 py-1 text-[11px] tracking-[0.04em] rounded-[3px] transition-colors duration-150 ${
                tab === t ? 'bg-d8-surface-3 text-d8-text' : 'text-d8-text-muted hover:text-d8-text'
              }`}
              style={{ fontWeight: tab === t ? 600 : 400 }}
            >
              {t === 'mcp' ? 'MCP' : 'MCP Dev Channel'}
            </button>
          ))}
        </div>
        <CopyButton text={code} />
      </div>
      <HighlightedCodeBlock
        code={code}
        lang="json"
        showHeader={false}
        showCopyButton={false}
        className="my-0 border-0 rounded-none shadow-none bg-transparent"
      />
      {tab === 'channel' && (
        <div className="px-4 pb-3 border-t border-d8-border/40">
          <p className="text-[12px] text-d8-text-muted pt-2">
            Research preview &mdash; Claude Code only. The <code className="font-mono text-d8-text text-[11px]">daemon8-channel</code> stdio process pushes high-severity observations directly into your session as they arrive, without polling.
          </p>
        </div>
      )}
    </div>
  )
}
