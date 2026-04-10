import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { getSession, getLicenses, signOut, deactivateLicense, removeLicense, setPassword, getApiBaseUrl, resendVerification, claimReferral, getReferralStats } from '#/lib/auth'
import { Daemon8Icon } from '#/components/Daemon8Logo'
import { seo } from '#/lib/seo'
import { getReferralCode, clearReferralCode } from '#/lib/referral'
import type { License, ReferralStats } from '#/lib/api'

export const Route = createFileRoute('/dashboard')({
  head: () => seo({
    title: 'Dashboard -- Daemon8',
    description: 'Manage your Daemon8 licenses and downloads.',
    path: '/dashboard',
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    verify: (search.verify as string) || undefined,
  }),
  loader: async () => {
    const session = await getSession()
    if (!session) throw redirect({ to: '/login' })
    const [licenses, apiBase, referralStats] = await Promise.all([
      getLicenses(),
      getApiBaseUrl(),
      getReferralStats(),
    ])
    const now = new Date().toISOString().split('T')[0]
    const expiringCutoffMs = Date.now() + 3 * 24 * 60 * 60 * 1000
    return { session, licenses, apiBase, referralStats, now, expiringCutoffMs }
  },
  component: DashboardPage,
})

function DashboardPage() {
  const { session, licenses, apiBase, referralStats, now, expiringCutoffMs } = Route.useLoaderData()
  const { verify } = Route.useSearch()
  const doSignOut = useServerFn(signOut)
  const doResendVerification = useServerFn(resendVerification)
  const doClaimReferral = useServerFn(claimReferral)
  const [passwordSet, setPasswordSet] = useState(session.has_password)
  const referralClaimFired = useRef(false)

  useEffect(() => {
    if (referralClaimFired.current) return
    referralClaimFired.current = true
    const code = getReferralCode()
    if (!code) return
    clearReferralCode()
    doClaimReferral({ data: { referralCode: code } }).catch(() => {})
  }, [])
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [verifyToast, setVerifyToast] = useState(verify === 'success')
  const [verificationSent, setVerificationSent] = useState(false)
  const [verificationError, setVerificationError] = useState('')

  async function handleSignOut() {
    await doSignOut()
    window.location.href = '/login'
  }

  async function handleResendVerification() {
    setVerificationError('')
    try {
      await doResendVerification()
      setVerificationSent(true)
    } catch (e) {
      setVerificationError(e instanceof Error ? e.message : 'Failed to send. Try again later.')
    }
  }

  const activeCount = licenses.filter((l) => !isExpired(l, now)).length
  const boundCount = licenses.filter((l) => l.machine_id).length

  return (
    <div className="da-dashboard">
      {showPasswordModal && (
        <SetPasswordModal
          onComplete={() => {
            setPasswordSet(true)
            setShowPasswordModal(false)
          }}
          onSkip={() => {
            setShowPasswordModal(false)
          }}
        />
      )}
      <header className="da-dashboard-header">
        <div className="da-dashboard-header__inner">
          <a href="/" className="da-dashboard-header__brand">
            <img src="/wordmark.svg" alt="Daemon8" className="da-header__logo-img" />
          </a>
          <div className="da-dashboard-header__user">
            <span className="da-dashboard-header__email">{session.email}</span>
            <button onClick={handleSignOut} className="da-dashboard-header__signout">
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {!session.email_verified && (
        <div className="da-verify-banner">
          <span>Verify your email to unlock all features. Check your inbox or </span>
          <button onClick={handleResendVerification} disabled={verificationSent} className="da-verify-banner__resend">
            {verificationSent ? 'Sent!' : 'resend verification email'}
          </button>
          {verificationError && (
            <span className="da-verify-banner__error">{verificationError}</span>
          )}
        </div>
      )}

      {verifyToast && (
        <div className="da-verify-toast">
          Email verified successfully.
          <button onClick={() => setVerifyToast(false)} className="da-verify-toast__close" aria-label="Dismiss">x</button>
        </div>
      )}

      <main className="da-dashboard-body">
        <div className="da-dashboard-top">
          <div>
            <div className="da-section__label">License Management</div>
            <h1 className="da-section__heading" style={{ marginBottom: '0.25rem' }}>Your Licenses</h1>
            <p className="da-hex-card__body" style={{ marginBottom: 0 }}>Manage device bindings and download the latest release.</p>
          </div>
          <div className="da-dashboard-top__actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.5rem' }}>
            {!passwordSet && (
              <button
                onClick={() => setShowPasswordModal(true)}
                className="da-pw-indicator"
              >
                Set a password
              </button>
            )}
            <AddLicenseButton apiBase={apiBase} emailVerified={session.email_verified} />
          </div>
        </div>

        <div className="da-dashboard-stats">
          <DashStat label="Total" value={licenses.length} />
          <DashStat label="Active" value={activeCount} accent="green" />
          <DashStat label="Machine-bound" value={boundCount} />
          <DashStat label="Expiring (72h)" value={licenses.filter((l) => expiringSoon(l, now, expiringCutoffMs)).length} accent="warn" />
        </div>

        {referralStats && <ReferralSection stats={referralStats} />}

        {licenses.length === 0 ? (
          <div className="da-hex-card" style={{ textAlign: 'center' }}>
            <div className="da-hex-card__title">No licenses found</div>
            <p className="da-hex-card__body" style={{ marginBottom: '1.5rem' }}>
              No licenses are associated with {session.email}.
            </p>
            <AddLicenseButton apiBase={apiBase} emailVerified={session.email_verified} />
          </div>
        ) : (
          <div className="da-dashboard-licenses">
            {licenses.map((lic) => (
              <LicenseCard key={lic.id} license={lic} now={now} expiringCutoffMs={expiringCutoffMs} apiBase={apiBase} emailVerified={session.email_verified} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function isExpired(lic: License, now: string) {
  return lic.expires_at < now
}

function expiringSoon(lic: License, now: string, cutoffMs: number) {
  if (isExpired(lic, now)) return false
  const expiresMs = new Date(lic.expires_at).getTime()
  return expiresMs <= cutoffMs
}

function isStale(lastVerifiedAt: string) {
  const diff = Date.now() - new Date(lastVerifiedAt).getTime()
  return diff > 48 * 60 * 60 * 1000
}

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

function LicenseCard({ license, now, expiringCutoffMs, apiBase, emailVerified }: { license: License; now: string; expiringCutoffMs: number; apiBase: string; emailVerified: boolean }) {
  const [showKey, setShowKey] = useState(false)
  const [deactivated, setDeactivated] = useState(false)
  const [deactivating, setDeactivating] = useState(false)
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false)
  const [checkingOut, setCheckingOut] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState('')
  const doDeactivate = useServerFn(deactivateLicense)
  const doRemoveLicense = useServerFn(removeLicense)
  const router = useRouter()
  const expired = isExpired(license, now)
  const soon = expiringSoon(license, now, expiringCutoffMs)
  const isTrial = !license.stripe_subscription_id
  const isCancelled = !!license.cancelled_at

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
      setConfirmingDeactivate(false)
    } catch {
      setDeactivating(false)
    }
  }

  async function handleRemoveLicense() {
    const expiresLabel = fmtDate(license.expires_at)
    const confirmed = window.confirm(
      `This will cancel billing for this license at the end of the current period. Your device will keep working until ${expiresLabel}. This cannot be undone.`,
    )
    if (!confirmed) return
    setRemoving(true)
    setRemoveError('')
    try {
      await doRemoveLicense({ data: { licenseId: license.id } })
      await router.invalidate()
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : 'Failed to remove license.')
      setRemoving(false)
    }
  }

  async function handleCheckout() {
    if (!emailVerified) {
      setCheckoutError('Verify your email before upgrading.')
      return
    }
    setCheckingOut(true)
    setCheckoutError('')
    try {
      const ref = getReferralCode()
      const res = await fetch(`${apiBase}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(ref ? { referral_code: ref } : {}),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setCheckoutError(data.error ?? 'Checkout failed.')
        setCheckingOut(false)
        return
      }
      const data = await res.json()
      if (data.url) {
        clearReferralCode()
        window.location.href = data.url
      }
    } catch {
      setCheckoutError('Checkout failed.')
      setCheckingOut(false)
    }
  }

  const [managing, setManaging] = useState(false)

  async function handleManageSubscription() {
    setManaging(true)
    setCheckoutError('')
    try {
      const res = await fetch(`${apiBase}/api/stripe/portal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseId: license.id }),
        credentials: 'include',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? 'Failed to load billing portal.')
      }
      const data = await res.json()
      if (data.url) window.location.href = data.url
      else throw new Error('No portal URL returned.')
    } catch (err) {
      setManaging(false)
      setCheckoutError(err instanceof Error ? err.message : 'Something went wrong.')
    }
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

      {!deactivated && !expired && (
        <DaemonStatus isInstalled={isInstalled} isRunning={isRunning} isStale={isStaleVerification} />
      )}

      <div className="da-lic-card__actions">
        {isTrial && !expired && (
          <button
            onClick={handleCheckout}
            disabled={checkingOut}
            className="da-btn da-btn--primary"
            style={{ fontSize: '0.75rem', minHeight: '32px', padding: '0 1rem', marginBottom: '0.5rem' }}
          >
            {checkingOut ? 'Redirecting...' : 'Upgrade'}
          </button>
        )}

        {checkoutError && <div className="da-auth-error">{checkoutError}</div>}

        {!isTrial && license.stripe_subscription_id && (
          <button
            onClick={handleManageSubscription}
            disabled={managing}
            className="da-btn da-btn--ghost"
            style={{ fontSize: '0.75rem', minHeight: '32px', padding: '0 1rem' }}
          >
            {managing ? 'Redirecting...' : 'Manage Subscription'}
          </button>
        )}

        {!isTrial && !isCancelled && !expired && (
          <button
            onClick={handleRemoveLicense}
            disabled={removing}
            className="da-btn da-btn--ghost da-btn--danger"
            style={{ fontSize: '0.8125rem' }}
          >
            {removing ? 'Removing...' : 'Remove License'}
          </button>
        )}

        {isCancelled && (
          <span className="da-lic-badge da-lic-badge--cancelled" style={{ fontSize: '0.75rem' }}>
            Cancelled -- ends {fmtDate(license.expires_at)}
          </span>
        )}

        {removeError && <div className="da-auth-error">{removeError}</div>}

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
{`# macOS
launchctl unload ~/Library/LaunchAgents/dev.daemon8.daemon.plist
rm ~/Library/LaunchAgents/dev.daemon8.daemon.plist

# Linux
systemctl --user disable --now daemon8
rm ~/.config/systemd/user/daemon8.service

# Remove binary and config (both platforms)
rm $(which daemon8)
rm -rf ~/.config/daemon8`}
          </code>
        </div>
      )}

      {!deactivated && !expired && (
        isRunning
          ? <CollapsibleInstall licenseId={license.id} />
          : <InstallSnippet licenseId={license.id} />
      )}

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
      <div suppressHydrationWarning style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color }}>{value}</div>
    </div>
  )
}

function InstallSnippet({ licenseId }: { licenseId: string }) {
  const [copied, setCopied] = useState(false)
  const cmd = `curl -fsSL https://daemon8.ai/install/${licenseId} | sh`

  async function copy() {
    await navigator.clipboard.writeText(cmd)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="da-lic-install">
      <div className="da-lic-install__label">Terminal</div>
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
      <div className="da-lic-install__note">macOS and Linux. Windows coming soon.</div>
    </div>
  )
}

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

function AddLicenseButton({ apiBase, emailVerified }: { apiBase: string; emailVerified: boolean }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleClick() {
    if (!emailVerified) {
      setError('Verify your email before purchasing.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const ref = getReferralCode()
      const res = await fetch(`${apiBase}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(ref ? { referral_code: ref } : {}),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'Checkout failed.')
        setLoading(false)
        return
      }
      const data = await res.json()
      if (data.url) {
        clearReferralCode()
        window.location.href = data.url
      }
    } catch {
      setError('Checkout failed.')
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={loading}
        className="da-btn da-btn--ghost da-dashboard-top__buy"
      >
        {loading ? 'Redirecting...' : '+ Add License'}
      </button>
      {error && <div className="da-auth-error" style={{ marginTop: '0.5rem' }}>{error}</div>}
    </div>
  )
}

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
        <details className="da-agent-setup__other">
          <summary>Other MCP clients (Cursor, Windsurf, etc.)</summary>
          <p>Add to your editor's MCP configuration:</p>
          <code className="da-agent-setup__json">
{`{
  "daemon8": {
    "transport": "http",
    "url": "http://localhost:9077/mcp"
  }
}`}
          </code>
        </details>
      </div>
    </div>
  )
}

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

function ReferralSection({ stats }: { stats: ReferralStats }) {
  const [copied, setCopied] = useState(false)

  async function copyLink() {
    await navigator.clipboard.writeText(stats.share_url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const earned = Math.floor(stats.credits_earned_cents / 100)
  const pending = Math.floor(stats.credits_pending_cents / 100)

  const shareText = encodeURIComponent(
    'Your AI agents can see your browser console and app logs in real time with Daemon8. Get $10 off your first year:'
  )
  const shareUrl = encodeURIComponent(stats.share_url)

  const shareLinks = {
    twitter: `https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`,
    reddit: `https://reddit.com/submit?url=${shareUrl}&title=${encodeURIComponent('Daemon8 — AI agents get live browser console and app log access ($10 off)')}`,
    email: `mailto:?subject=${encodeURIComponent('Try Daemon8 — $10 off your first year')}&body=${encodeURIComponent(`I've been using Daemon8 to give my AI agents live access to my browser console and app logs. No more guessing what's happening at runtime.\n\nGet $10 off your first year: ${stats.share_url}`)}`,
  }

  return (
    <div className="da-hex-card da-referral-section">
      <div className="da-referral-section__header">
        <div>
          <div className="da-section__label" style={{ marginBottom: '0.25rem' }}>Referral Program</div>
          <h2 className="da-hex-card__title" style={{ fontSize: '1.0625rem', marginBottom: 0 }}>
            Give $10, Get $10
          </h2>
        </div>
        <div className="da-dashboard-stats da-referral-stats">
          <DashStat label="Signups" value={stats.signups_count} />
          <DashStat label="Paid" value={stats.conversions_count} accent="green" />
          <DashStat label="Earned" value={earned} />
          <DashStat label="Pending" value={pending} accent={pending > 0 ? 'warn' : undefined} />
        </div>
      </div>

      <div className="da-referral-link-block">
        <div className="da-referral-link-block__label">
          <span className="da-section__label">Your permanent referral link</span>
          <span className="da-referral-link-block__badge">never changes</span>
        </div>
        <div className="da-referral-link-block__url">
          <code className="da-referral-link-block__code">{stats.share_url}</code>
          <button
            className="da-referral-link-block__copy"
            onClick={copyLink}
            title="Copy link"
          >
            {copied ? (
              <>
                <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="var(--da-green)" strokeWidth="2.5">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                <span>Copied</span>
              </>
            ) : (
              <>
                <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                </svg>
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <div className="da-referral-share">
          <span className="da-section__label">Share via</span>
          <div className="da-referral-share__buttons">
            <a
              href={shareLinks.twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="da-referral-share__btn"
              title="Share on X / Twitter"
            >
              <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
              X / Twitter
            </a>
            <a
              href={shareLinks.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="da-referral-share__btn"
              title="Share on LinkedIn"
            >
              <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
              LinkedIn
            </a>
            <a
              href={shareLinks.reddit}
              target="_blank"
              rel="noopener noreferrer"
              className="da-referral-share__btn"
              title="Share on Reddit"
            >
              <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
              </svg>
              Reddit
            </a>
            <a
              href={shareLinks.email}
              className="da-referral-share__btn"
              title="Share via email"
            >
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M2 7l10 7 10-7" />
              </svg>
              Email
            </a>
          </div>
        </div>
      </div>

      <details className="da-referral-how">
        <summary className="da-section__label" style={{ cursor: 'pointer' }}>How it works</summary>
        <p className="da-hex-card__body" style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
          Share your link. When someone signs up and subscribes, they get $10 off their first year
          and you get $10 applied to your account. Credits reduce your next invoice automatically.
          Your link is permanent and tied to your account.
        </p>
        <p style={{ fontSize: '0.75rem', color: 'var(--da-muted)' }}>
          Credits are applied after a 14-day hold.{' '}
          <a href="/referral-terms" style={{ color: 'var(--da-muted)', textDecoration: 'underline' }}>Referral terms</a>.
        </p>
      </details>
    </div>
  )
}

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
