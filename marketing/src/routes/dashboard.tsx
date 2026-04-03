import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { getSession, getLicenses, signOut } from '#/lib/auth'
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
    if (!session) return { session: null, licenses: [] as License[] }
    const licenses = await getLicenses()
    return { session, licenses: licenses as License[] }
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
  stripe_subscription_id: string | null
}

// ─── Dashboard Shell ──────────────────────────────────────────────────────────

function DashboardPage() {
  const { session, licenses } = Route.useLoaderData()
  const navigate = useNavigate()
  const doSignOut = useServerFn(signOut)

  if (!session) {
    navigate({ to: '/login' })
    return null
  }

  async function handleSignOut() {
    await doSignOut()
    navigate({ to: '/login' })
  }

  const now = new Date().toISOString().split('T')[0]
  const activeCount = licenses.filter((l) => !isExpired(l, now)).length
  const boundCount = licenses.filter((l) => l.machine_id).length

  return (
    <div className="da-dashboard">
      {/* Header */}
      <header className="da-dashboard-header">
        <div className="da-dashboard-header__inner">
          <a href="/" className="da-dashboard-header__brand">
            <Daemon8Icon size={22} />
            <span className="da-header__wordmark">DAEMON<span>8</span></span>
          </a>
          <div className="da-dashboard-header__user">
            <span className="da-dashboard-header__email">{session.email}</span>
            <button onClick={handleSignOut} className="da-dashboard-header__signout">
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Body */}
      <main className="da-dashboard-body">
        {/* Page heading */}
        <div className="da-dashboard-top">
          <div>
            <div className="da-section__label">License Management</div>
            <h1 className="da-section__heading" style={{ marginBottom: '0.25rem' }}>Your Licenses</h1>
            <p className="da-hex-card__body">Manage device bindings and download the latest release.</p>
          </div>
          <a href="/#pricing" className="da-btn da-btn--ghost da-dashboard-top__buy">
            + Add License
          </a>
        </div>

        {/* Stats row */}
        <div className="da-dashboard-stats">
          <DashStat label="Total" value={licenses.length} />
          <DashStat label="Active" value={activeCount} accent="green" />
          <DashStat label="Machine-bound" value={boundCount} />
          <DashStat label="Expiring soon" value={licenses.filter((l) => expiringSoon(l, now)).length} accent="warn" />
        </div>

        {/* License list or empty */}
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
              <LicenseCard key={lic.id} license={lic} now={now} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isExpired(lic: License, now: string) {
  return lic.expires_at < now && !lic.stripe_subscription_id
}

function expiringSoon(lic: License, now: string) {
  if (isExpired(lic, now)) return false
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() + 14)
  return lic.expires_at <= cutoff.toISOString().split('T')[0]
}

// ─── Stat block ───────────────────────────────────────────────────────────────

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

// ─── License Card ─────────────────────────────────────────────────────────────

function LicenseCard({ license, now }: { license: License; now: string }) {
  const [showKey, setShowKey] = useState(false)
  const expired = isExpired(license, now)
  const soon = expiringSoon(license, now)

  const statusLabel = expired ? 'Expired' : soon ? 'Expiring soon' : 'Active'
  const statusMod = expired ? 'da-lic-badge--expired' : soon ? 'da-lic-badge--warn' : 'da-lic-badge--active'

  // Derive a display key from the license id — real keys live in id field
  const keyDisplay = showKey ? license.id : obscure(license.id)

  return (
    <div className="da-hex-card da-lic-card">
      {/* Top row: key + status */}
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

      {/* Meta grid */}
      <div className="da-lic-card__meta">
        <MetaItem label="Machine" value={license.machine_id ? truncate(license.machine_id, 14) : 'Unbound'} dim={!license.machine_id} />
        <MetaItem label="Activated" value={license.activated_at ? fmtDate(license.activated_at) : 'Not yet'} />
        <MetaItem label="Expires" value={fmtDate(license.expires_at)} accent={expired ? 'error' : soon ? 'warn' : undefined} />
        <MetaItem label="Subscription" value={license.stripe_subscription_id ? 'Active' : 'One-time'} />
      </div>

      {/* Install snippet */}
      <InstallSnippet licenseId={license.id} />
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
  const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.userAgent)
  const isWindows = typeof navigator !== 'undefined' && /Win/.test(navigator.userAgent)

  const cmd = isWindows
    ? `irm https://daemon8.ai/install/${licenseId}.ps1 | iex`
    : `curl -fsSL https://daemon8.ai/install/${licenseId} | sh`

  const platform = isWindows ? 'PowerShell' : isMac ? 'macOS Terminal' : 'Linux Shell'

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

// ─── Utils ────────────────────────────────────────────────────────────────────

function obscure(key: string) {
  // Show first segment (prefix up to first _) then redact the rest
  const parts = key.split('_')
  if (parts.length < 2) return key.slice(0, 4) + '••••••••••••••••••••'
  return parts[0] + '_' + '•'.repeat(Math.min(parts[1].length, 20))
}

function truncate(str: string, len: number) {
  return str.length > len ? str.slice(0, len) + '…' : str
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
