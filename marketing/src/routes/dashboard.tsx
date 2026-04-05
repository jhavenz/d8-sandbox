import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { getSession, getLicenses, signOut, deactivateLicense, setPassword, getApiBaseUrl } from '#/lib/auth'
import { Daemon8Icon } from '#/components/Daemon8Logo'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/dashboard')({
  head: () => seo({
    title: 'Dashboard -- Daemon8',
    description: 'Manage your Daemon8 licenses and downloads.',
    path: '/dashboard',
  }),
  loader: async () => {
    const session = await getSession()
    if (!session) throw redirect({ to: '/login' })
    const licenses = await getLicenses()
    const apiBase = await getApiBaseUrl()
    return { session, licenses: licenses as License[], apiBase }
  },
  component: DashboardPage,
})

interface License {
  id: string
  email: string
  machine_id: string | null
  created_at: string
  expires_at: string
  activated_at: string | null
  last_verified_at: string | null
  stripe_subscription_id: string | null
}

function DashboardPage() {
  const { session, licenses, apiBase } = Route.useLoaderData()
  const doSignOut = useServerFn(signOut)
  const [passwordSet, setPasswordSet] = useState(session.has_password)
  const [skippedModal, setSkippedModal] = useState(false)

  useEffect(() => {
    if (!session.has_password && localStorage.getItem('daemon8_pw_skipped')) {
      setSkippedModal(true)
    }
  }, [])

  async function handleSignOut() {
    await doSignOut()
    window.location.href = '/login'
  }

  const now = new Date().toISOString().split('T')[0]
  const activeCount = licenses.filter((l) => !isExpired(l, now)).length
  const boundCount = licenses.filter((l) => l.machine_id).length

  return (
    <div className="da-dashboard">
      {!passwordSet && !skippedModal && (
        <SetPasswordModal
          onComplete={() => {
            localStorage.removeItem('daemon8_pw_skipped')
            setPasswordSet(true)
          }}
          onSkip={() => {
            localStorage.setItem('daemon8_pw_skipped', new Date().toISOString())
            setSkippedModal(true)
          }}
        />
      )}
      <header className="da-dashboard-header">
        <div className="da-dashboard-header__inner">
          <a href="/" className="da-dashboard-header__brand">
            <Daemon8Icon size={22} />
            <span className="da-header__wordmark">DAEMON<span>8</span></span>
          </a>
          <div className="da-dashboard-header__user">
            {!passwordSet && (
              <button
                onClick={() => setSkippedModal(false)}
                className="da-pw-indicator"
              >
                Set a password
              </button>
            )}
            <span className="da-dashboard-header__email">{session.email}</span>
            <button onClick={handleSignOut} className="da-dashboard-header__signout">
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="da-dashboard-body">
        <div className="da-dashboard-top">
          <div>
            <div className="da-section__label">License Management</div>
            <h1 className="da-section__heading" style={{ marginBottom: '0.25rem' }}>Your Licenses</h1>
            <p className="da-hex-card__body">Manage device bindings and download the latest release.</p>
          </div>
          <AddLicenseButton apiBase={apiBase} />
        </div>

        <div className="da-dashboard-stats">
          <DashStat label="Total" value={licenses.length} />
          <DashStat label="Active" value={activeCount} accent="green" />
          <DashStat label="Machine-bound" value={boundCount} />
          <DashStat label="Expiring (72h)" value={licenses.filter((l) => expiringSoon(l, now)).length} accent="warn" />
        </div>

        {licenses.length === 0 ? (
          <div className="da-hex-card" style={{ textAlign: 'center' }}>
            <div className="da-hex-card__title">No licenses found</div>
            <p className="da-hex-card__body" style={{ marginBottom: '1.5rem' }}>
              No licenses are associated with {session.email}.
            </p>
            <a href="/#pricing" className="da-btn da-btn--primary">
              Get Daemon8
            </a>
          </div>
        ) : (
          <div className="da-dashboard-licenses">
            {licenses.map((lic) => (
              <LicenseCard key={lic.id} license={lic} now={now} apiBase={apiBase} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

// Helpers

function isExpired(lic: License, now: string) {
  // A license is expired if expires_at is in the past, regardless of
  // subscription status. If a renewal webhook extends expires_at, this
  // will reflect that. We don't mask stale data with the subscription flag.
  return lic.expires_at < now
}

function expiringSoon(lic: License, now: string) {
  if (isExpired(lic, now)) return false
  const nowMs = Date.now()
  const expiresMs = new Date(lic.expires_at).getTime()
  const thresholdMs = 72 * 60 * 60 * 1000 // 72 hours in ms
  return (expiresMs - nowMs) <= thresholdMs
}

function isStale(lastVerifiedAt: string) {
  const diff = Date.now() - new Date(lastVerifiedAt).getTime()
  return diff > 48 * 60 * 60 * 1000 // 48 hours
}

// Stat block

function DashStat({ label, value, accent }: { label: string; value: number; accent?: 'green' | 'warn' }) {
  const valueClass = accent === 'green'
    ? 'da-stat__value da-stat__value--green'
    : accent === 'warn'
      ? 'da-stat__value da-stat__value--warn'
      : 'da-stat__value'

  return (
    <div className="da-hex-card da-dashboard-stat">
      <div className={valueClass}>{value}</div>
      <div className="da-stat__label">{label}</div>
    </div>
  )
}

// License Card

function LicenseCard({ license, now, apiBase }: { license: License; now: string; apiBase: string }) {
  const [showKey, setShowKey] = useState(false)
  const [deactivated, setDeactivated] = useState(false)
  const [deactivating, setDeactivating] = useState(false)
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false)
  const [checkingOut, setCheckingOut] = useState(false)
  const doDeactivate = useServerFn(deactivateLicense)
  const expired = isExpired(license, now)
  const soon = expiringSoon(license, now)
  const isTrial = !license.stripe_subscription_id

  // License state for install/agent section
  const isInstalled = !!license.activated_at
  const isRunning = !!license.last_verified_at && !isStale(license.last_verified_at)
  const isStaleVerification = !!license.last_verified_at && isStale(license.last_verified_at)

  const statusLabel = expired ? 'Expired' : soon ? 'Expiring soon' : isTrial ? 'Free Trial' : 'Active'
  const statusMod = expired ? 'da-lic-badge--expired' : soon ? 'da-lic-badge--warn' : isTrial ? 'da-lic-badge--trial' : 'da-lic-badge--active'

  const keyDisplay = showKey ? license.id : obscure(license.id)

  async function handleDeactivate() {
    setDeactivating(true)
    try {
      await doDeactivate({ data: { licenseId: license.id } })
      setDeactivated(true)
    } catch {
      setDeactivating(false)
    }
    setConfirmingDeactivate(false)
  }

  async function handleCheckout() {
    setCheckingOut(true)
    try {
      const res = await fetch(`${apiBase}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      })
      const data = await res.json()
      if (data.url) window.location.href = data.url
    } catch {
      setCheckingOut(false)
    }
  }

  async function handleManageSubscription() {
    const res = await fetch(`${apiBase}/api/stripe/portal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseId: license.id }),
      credentials: 'include',
    })
    const data = await res.json()
    if (data.url) window.location.href = data.url
  }

  return (
    <div className="da-hex-card da-lic-card">
      <div className="da-lic-card__top">
        <div>
          <div className="da-section__label" style={{ marginBottom: '0.25rem' }}>License Key</div>
          <div className="da-lic-card__key">
            <span>{keyDisplay}</span>
            <button className="da-lic-card__toggle" onClick={() => setShowKey((v) => !v)}>
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>
        <span className={`da-lic-badge ${statusMod}`}>{statusLabel}</span>
      </div>

      <div className="da-lic-card__meta">
        <MetaItem label="Machine" value={license.machine_id ? truncate(license.machine_id, 14) : 'Unbound'} dim={!license.machine_id} />
        <MetaItem label="Activated" value={license.activated_at ? fmtDate(license.activated_at) : 'Not yet'} />
        <MetaItem label="Expires" value={fmtDate(license.expires_at)} accent={expired ? 'error' : soon ? 'warn' : undefined} />
        <MetaItem label="Last seen" value={license.last_verified_at ? fmtRelative(license.last_verified_at) : 'Never'} dim={!license.last_verified_at} />
      </div>

      {/* Daemon status indicator */}
      {!deactivated && !expired && (
        <DaemonStatus isInstalled={isInstalled} isRunning={isRunning} isStale={isStaleVerification} />
      )}

      {/* Actions */}
      <div className="da-lic-card__actions">
        {isTrial && !expired && (
          <button
            onClick={handleCheckout}
            disabled={checkingOut}
            className="da-btn da-btn--primary"
            style={{ fontSize: '0.8125rem' }}
          >
            {checkingOut ? 'Redirecting...' : 'Upgrade'}
          </button>
        )}

        {!isTrial && license.stripe_subscription_id && (
          <button onClick={handleManageSubscription} className="da-btn da-btn--ghost" style={{ fontSize: '0.8125rem' }}>
            Manage Subscription
          </button>
        )}

        {license.machine_id && !deactivated && !confirmingDeactivate && (
          <button
            onClick={() => setConfirmingDeactivate(true)}
            className="da-btn da-btn--ghost da-btn--danger"
            style={{ fontSize: '0.8125rem' }}
          >
            Deactivate Device
          </button>
        )}

        {confirmingDeactivate && (
          <div className="da-confirm-inline">
            <span className="da-confirm-inline__text">Unbind this license from the machine?</span>
            <button
              onClick={handleDeactivate}
              disabled={deactivating}
              className="da-btn da-btn--danger"
              style={{ fontSize: '0.75rem' }}
            >
              {deactivating ? 'Deactivating...' : 'Confirm'}
            </button>
            <button
              onClick={() => setConfirmingDeactivate(false)}
              className="da-btn da-btn--ghost"
              style={{ fontSize: '0.75rem' }}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {deactivated && (
        <div className="da-lic-card__uninstall">
          <div className="da-section__label" style={{ marginBottom: '0.5rem' }}>Device deactivated. To uninstall:</div>
          <code className="da-lic-install__cmd" style={{ display: 'block', whiteSpace: 'pre-wrap', fontSize: '0.75rem' }}>
{`# Stop and remove the service
launchctl unload ~/Library/LaunchAgents/ai.daemon8.plist
rm ~/Library/LaunchAgents/ai.daemon8.plist

# Remove binary and config
rm $(which daemon8)
rm -rf ~/.config/daemon8`}
          </code>
        </div>
      )}

      {/* Install snippet: prominent when not installed, collapsed when running */}
      {!deactivated && !expired && (
        isRunning
          ? <CollapsibleInstall licenseId={license.id} />
          : <InstallSnippet licenseId={license.id} />
      )}

      {/* Agent connection instructions: show after install */}
      {!deactivated && !expired && isInstalled && (
        <AgentSetup />
      )}
    </div>
  )
}

function MetaItem({ label, value, dim, accent }: { label: string; value: string; dim?: boolean; accent?: 'warn' | 'error' }) {
  const color = accent === 'error' ? 'var(--da-red, #f85149)' : accent === 'warn' ? '#D29922' : dim ? 'var(--da-muted)' : 'var(--da-text)'
  return (
    <div>
      <div className="da-section__label" style={{ marginBottom: '0.2rem' }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color }}>{value}</div>
    </div>
  )
}

function InstallSnippet({ licenseId }: { licenseId: string }) {
  const [copied, setCopied] = useState(false)
  const [detectedPlatform, setDetectedPlatform] = useState<'mac' | 'windows' | 'linux'>('linux')

  useEffect(() => {
    const ua = navigator.userAgent
    if (/Mac/.test(ua)) setDetectedPlatform('mac')
    else if (/Win/.test(ua)) setDetectedPlatform('windows')
  }, [])

  const cmd = detectedPlatform === 'windows'
    ? `irm https://daemon8.ai/install/${licenseId}.ps1 | iex`
    : `curl -fsSL https://daemon8.ai/install/${licenseId} | sh`

  const platform = detectedPlatform === 'windows' ? 'PowerShell' : detectedPlatform === 'mac' ? 'macOS Terminal' : 'Linux Shell'

  async function copy() {
    await navigator.clipboard.writeText(cmd)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="da-lic-install">
      <div className="da-lic-install__label">{platform}</div>
      <div className="da-lic-install__row">
        <code className="da-lic-install__cmd">{cmd}</code>
        <button className="da-lic-install__copy" onClick={copy} title="Copy command">
          {copied ? (
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="var(--da-green)" strokeWidth="2">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          ) : (
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
            </svg>
          )}
        </button>
      </div>
    </div>
  )
}

// Set Password Modal (forced on first OAuth login)

function SetPasswordModal({ onComplete, onSkip }: { onComplete: () => void; onSkip: () => void }) {
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const doSetPassword = useServerFn(setPassword)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (pw.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (pw !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await doSetPassword({ data: { password: pw, passwordConfirmation: confirm } })
      onComplete()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="da-modal-overlay">
      <div className="da-hex-card da-modal">
        <div className="da-section__label" style={{ marginBottom: '0.25rem' }}>Account Setup</div>
        <h2 className="da-hex-card__title" style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>
          Set Your Password
        </h2>
        <p className="da-hex-card__body" style={{ marginBottom: '1.25rem' }}>
          You signed in with a social account. Set a password so you can
          also sign in with email anytime, or skip this for now.
        </p>

        <form onSubmit={handleSubmit} className="da-auth-form">
          <div className="da-auth-field">
            <label className="da-auth-field__label" htmlFor="new-pw">Password</label>
            <input
              id="new-pw"
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="At least 8 characters"
              required
              minLength={8}
              className="da-auth-input"
            />
          </div>
          <div className="da-auth-field">
            <label className="da-auth-field__label" htmlFor="confirm-pw">Confirm Password</label>
            <input
              id="confirm-pw"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm your password"
              required
              className="da-auth-input"
            />
          </div>

          {error && <div className="da-auth-error">{error}</div>}

          <div className="da-modal__actions">
            <button type="submit" disabled={loading} className="da-btn da-btn--primary da-auth-submit">
              {loading ? 'Saving...' : 'Set Password'}
            </button>
            <button type="button" onClick={onSkip} className="da-btn da-btn--ghost da-modal__skip">
              Skip for now
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Add License button -- uses Stripe checkout directly, no redirect loop

function AddLicenseButton({ apiBase }: { apiBase: string }) {
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      const res = await fetch(`${apiBase}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      })
      const data = await res.json()
      if (data.url) window.location.href = data.url
    } catch {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="da-btn da-btn--ghost da-dashboard-top__buy"
    >
      {loading ? 'Redirecting...' : '+ Add License'}
    </button>
  )
}

// Daemon status indicator

function DaemonStatus({ isInstalled, isRunning, isStale }: { isInstalled: boolean; isRunning: boolean; isStale: boolean }) {
  if (!isInstalled) {
    return (
      <div className="da-daemon-status da-daemon-status--not-installed">
        <span className="da-daemon-status__dot" />
        <span>Not installed -- run the command below to get started</span>
      </div>
    )
  }

  if (isRunning) {
    return (
      <div className="da-daemon-status da-daemon-status--running">
        <span className="da-daemon-status__dot" />
        <span>Daemon running</span>
      </div>
    )
  }

  if (isStale) {
    return (
      <div className="da-daemon-status da-daemon-status--stale">
        <span className="da-daemon-status__dot" />
        <span>Daemon not seen in over 48 hours -- check that the service is running</span>
      </div>
    )
  }

  return (
    <div className="da-daemon-status da-daemon-status--installed">
      <span className="da-daemon-status__dot" />
      <span>Installed, waiting for first check-in</span>
    </div>
  )
}

// Agent connection instructions

function AgentSetup() {
  const [copied, setCopied] = useState(false)
  const cmd = 'claude mcp add daemon8 --transport http http://localhost:9077/mcp'

  async function copy() {
    await navigator.clipboard.writeText(cmd)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="da-agent-setup">
      <div className="da-section__label" style={{ marginBottom: '0.5rem' }}>Connect an AI Agent</div>
      <p className="da-agent-setup__desc">
        Add daemon8 as an MCP tool source so your agent can observe and act on your runtime.
      </p>
      <div className="da-agent-setup__commands">
        <div className="da-agent-setup__cmd-group">
          <div className="da-agent-setup__cmd-label">Claude Code</div>
          <div className="da-lic-install__row">
            <code className="da-lic-install__cmd">{cmd}</code>
            <button className="da-lic-install__copy" onClick={copy} title="Copy command">
              {copied ? (
                <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="var(--da-green)" strokeWidth="2">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              ) : (
                <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                </svg>
              )}
            </button>
          </div>
        </div>
        <div className="da-agent-setup__cmd-group">
          <div className="da-agent-setup__cmd-label">Other MCP Clients</div>
          <code className="da-lic-install__cmd" style={{ display: 'block', fontSize: '0.75rem' }}>
            HTTP transport: http://localhost:9077/mcp
          </code>
        </div>
      </div>
    </div>
  )
}

// Collapsible install snippet for when daemon is already running

function CollapsibleInstall({ licenseId }: { licenseId: string }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="da-collapsible-install">
      <button
        className="da-collapsible-install__toggle"
        onClick={() => setExpanded((v) => !v)}
      >
        {expanded ? 'Hide install command' : 'Show install command'}
      </button>
      {expanded && <InstallSnippet licenseId={licenseId} />}
    </div>
  )
}

// Utils

function obscure(key: string) {
  const parts = key.split('_')
  if (parts.length < 2) return key.slice(0, 4) + '••••••••••••••••••••'
  return parts[0] + '_' + '•'.repeat(Math.min(parts[1].length, 20))
}

function truncate(str: string, len: number) {
  return str.length > len ? str.slice(0, len) + '...' : str
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function fmtRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}
