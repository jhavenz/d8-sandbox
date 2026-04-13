import { useState } from 'react';
import { Link } from 'react-router';
import { Wordmark } from './Wordmark';
import { CopyButton } from './CopyButton';
import { Eye, EyeOff, ChevronDown, ChevronUp } from 'lucide-react';

type DashState = 'unauth' | 'free' | 'pro';

const MOCK_ULID = '01JQVKR8F3AXN7BWTP2GHM4E9Z';

const mockSubscription = {
  id: 'sub_8f3a1b2c4d5e6f7890123456',
  plan: 'pro' as const,
  status: 'active' as const,
  created_at: '2026-01-15T10:00:00Z',
  expires_at: '2027-01-15T10:00:00Z',
  last_payment_at: '2026-01-15T10:00:00Z',
  days_remaining: 278,
  devices: [
    { machine_id: 'MacBook-Pro-M2.local', last_seen: '2026-04-12T08:00:00Z', platform: 'macOS (ARM64)' },
    { machine_id: 'dev-linux-01', last_seen: '2026-04-11T12:00:00Z', platform: 'Linux (x86_64)' },
  ],
};

const statusColors: Record<string, { bg: string; text: string; dot: string }> = {
  active: { bg: 'bg-d8-primary/10', text: 'text-d8-primary', dot: 'bg-d8-primary' },
  expiring: { bg: 'bg-d8-primary/10', text: 'text-d8-primary/70', dot: 'bg-d8-primary/70' },
  past_due: { bg: 'bg-d8-error/10', text: 'text-d8-error', dot: 'bg-d8-error' },
  expired: { bg: 'bg-d8-error/10', text: 'text-d8-error', dot: 'bg-d8-error' },
};

function DashHeader({ state, email }: { state: DashState; email?: string }) {
  return (
    <header className="border-b border-d8-border h-16 flex items-center px-4">
      <div className="mx-auto max-w-[720px] w-full flex items-center justify-between">
        <Link to="/"><Wordmark size="sm" /></Link>
        <div className="flex items-center gap-4 text-[13px]">
          {state === 'unauth' ? (
            <Link to="/login" className="text-d8-primary hover:opacity-80 transition-opacity">Sign in</Link>
          ) : (
            <>
              <span className="text-d8-text-muted">{email}</span>
              <button className="text-d8-text-muted hover:text-d8-text transition-colors duration-200">Sign Out</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function DashboardPage() {
  const [state, setState] = useState<DashState>('pro');
  const [showKey, setShowKey] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const installCmd = `curl -fsSL https://daemon8.ai/install/${MOCK_ULID} | sh`;
  const masked = MOCK_ULID.slice(0, 6) + '\u2022'.repeat(14) + MOCK_ULID.slice(-4);
  const sc = statusColors[mockSubscription.status];

  return (
    <div className="min-h-screen">
      <DashHeader state={state} email={state !== 'unauth' ? 'dev@example.com' : undefined} />

      {/* Demo state switcher */}
      <div className="mx-auto max-w-[720px] px-4 mt-4">
        <div className="flex gap-2 text-[12px]">
          {(['unauth', 'free', 'pro'] as DashState[]).map(s => (
            <button key={s} onClick={() => setState(s)} className={`px-2 py-1 rounded-[4px] border transition-colors duration-200 ${state === s ? 'border-d8-primary text-d8-primary' : 'border-d8-border text-d8-text-muted'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[720px] px-4 py-10">
        {state === 'unauth' && (
          <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-6 md:p-8 text-center max-w-[480px] mx-auto">
            <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>GET STARTED</p>
            <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-2">Get started with Daemon8</h1>
            <p className="text-[15px] text-d8-text-muted mb-6">Sign up to get started with Daemon8. Free includes application telemetry and multi-agent coordination for every AI agent.</p>
            <div className="flex flex-col gap-3">
              <Link to="/start" className="px-4 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>Sign Up Free</Link>
              <Link to="/login" className="px-4 py-3 border border-d8-border-bright text-d8-text rounded-[4px] text-[14px] hover:bg-d8-surface-2 transition-colors duration-200">Sign in to existing account</Link>
            </div>
          </div>
        )}

        {state === 'free' && (
          <div className="max-w-[560px] mx-auto">
            <p className="text-[13px] text-d8-primary tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>FREE PLAN</p>
            <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-2">Daemon8 Free</h1>
            <p className="text-[15px] text-d8-text-muted mb-6">Application telemetry and multi-agent coordination are ready. Install the daemon using your install command below.</p>

            {/* Install command */}
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
              <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>YOUR INSTALL COMMAND</p>
              <div className="border border-d8-border-bright rounded-[4px] bg-d8-surface-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-[13px] text-d8-text break-all">{installCmd}</code>
                  <CopyButton text={installCmd} />
                </div>
              </div>
              <p className="text-[12px] text-d8-text-muted mt-2">This command is unique to your account. Do not share it.</p>
            </div>

            {/* Post-install */}
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
              <p className="text-[14px] text-d8-text mb-1" style={{ fontWeight: 500 }}>After install</p>
              <p className="text-[14px] text-d8-text-muted">Run <code className="font-mono text-d8-text text-[13px]">daemon8 setup</code> to write MCP configs for Claude Code, Cursor, and Windsurf.</p>
            </div>

            {/* Upgrade */}
            <div className="border border-d8-primary/30 rounded-[8px] bg-d8-surface-2 p-5 text-center">
              <p className="text-[15px] text-d8-text mb-2" style={{ fontWeight: 500 }}>Want browser and device observation?</p>
              <p className="text-[14px] text-d8-text-muted mb-4">Upgrade to Pro for CDP browser access, ADB device logs, and active control tools. Unlimited devices.</p>
              <button className="px-6 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>
                Upgrade to Pro &mdash; $100/year
              </button>
            </div>
          </div>
        )}

        {state === 'pro' && (
          <>
            <div className="mb-6">
              <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>PRO SUBSCRIPTION</p>
              <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-1">Daemon8 Pro</h1>
              <p className="text-[15px] text-d8-text-muted">Unlimited devices. Browser and device observation included.</p>
            </div>

            {/* Subscription card */}
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 overflow-hidden mb-6">
              <div className="p-4 md:p-5">
                {/* Status badge + plan */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="text-[15px] text-d8-text" style={{ fontWeight: 500 }}>Pro &mdash; $100/year</p>
                    <p className="text-[13px] text-d8-text-muted mt-0.5">Renews {new Date(mockSubscription.expires_at).toLocaleDateString()}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[24px] text-[12px] tracking-[0.05em] ${sc.bg} ${sc.text}`} style={{ fontWeight: 500 }}>
                    <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                    {mockSubscription.status.toUpperCase()}
                  </span>
                </div>

                {/* Account token */}
                <div className="mb-4">
                  <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>ACCOUNT TOKEN</p>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-[13px] text-d8-text">{showKey ? MOCK_ULID : masked}</code>
                    <button onClick={() => setShowKey(!showKey)} className="text-d8-text-muted hover:text-d8-text shrink-0">
                      {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <CopyButton text={MOCK_ULID} />
                  </div>
                </div>

                {/* Meta grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-[13px] mb-4">
                  {[
                    ['Plan', 'Pro'],
                    ['Started', new Date(mockSubscription.created_at).toLocaleDateString()],
                    ['Days remaining', String(mockSubscription.days_remaining)],
                  ].map(([label, val]) => (
                    <div key={label}>
                      <p className="text-d8-text-muted tracking-[0.05em]" style={{ fontWeight: 500 }}>{label}</p>
                      <p className="font-mono text-d8-text">{val}</p>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  <button className="px-3 py-1.5 border border-d8-border-bright rounded-[4px] text-[13px] text-d8-text-muted hover:text-d8-text transition-colors duration-200">Manage Subscription</button>
                </div>
              </div>
            </div>

            {/* Install command */}
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
              <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>INSTALL ON ANY DEVICE</p>
              <div className="border border-d8-border-bright rounded-[4px] bg-d8-surface-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-[12px] md:text-[13px] text-d8-text break-all">{installCmd}</code>
                  <CopyButton text={installCmd} />
                </div>
              </div>
              <p className="text-[12px] text-d8-text-muted mt-2">Run this command on any machine. Your Pro subscription covers unlimited devices.</p>
            </div>

            {/* Agent setup toggle */}
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
              <button onClick={() => setShowSetup(!showSetup)} className="flex items-center gap-1 text-[14px] text-d8-text hover:text-d8-primary transition-colors duration-200" style={{ fontWeight: 500 }}>
                Agent setup {showSetup ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              {showSetup && (
                <div className="mt-3 p-3 bg-d8-surface-2 border border-d8-border rounded-[4px]">
                  <p className="text-[12px] text-d8-text-muted mb-2">Claude Code MCP config:</p>
                  <pre className="font-mono text-[12px] text-d8-text overflow-x-auto">{`{
  "mcpServers": {
    "daemon8": {
      "command": "daemon8",
      "args": ["mcp"]
    }
  }
}`}</pre>
                </div>
              )}
            </div>

            {/* Connected devices */}
            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 overflow-hidden">
              <div className="px-4 md:px-5 py-3 border-b border-d8-border flex items-center justify-between">
                <p className="text-[12px] text-d8-text-muted tracking-[0.05em]" style={{ fontWeight: 500 }}>CONNECTED DEVICES ({mockSubscription.devices.length})</p>
              </div>
              <div className="divide-y divide-d8-border/50">
                {mockSubscription.devices.map(d => (
                  <div key={d.machine_id} className="px-4 md:px-5 py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-[13px] text-d8-text">{d.machine_id}</p>
                      <p className="text-[12px] text-d8-text-muted">{d.platform}</p>
                    </div>
                    <p className="text-[12px] text-d8-text-muted shrink-0">Last seen {new Date(d.last_seen).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}