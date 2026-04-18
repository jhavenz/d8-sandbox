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

export function McpConfigTabs() {
  return (
    <div className="relative border border-d8-border-bright rounded-[10px] bg-d8-surface-2 overflow-hidden my-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
      <div className="flex items-center justify-end px-3 py-2 border-b border-d8-border bg-d8-surface-1/80">
        <CopyButton text={MCP_STANDARD} />
      </div>
      <HighlightedCodeBlock
        code={MCP_STANDARD}
        lang="json"
        showHeader={false}
        showCopyButton={false}
        className="my-0 border-0 rounded-none shadow-none bg-transparent"
      />
    </div>
  )
}
