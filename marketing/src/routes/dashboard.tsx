import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { getSession, getLicenses, signOut, deactivateLicense, removeLicense, setPassword, getApiBaseUrl, resendVerification, reVerifyLicense } from '#/lib/auth'
import PulseBadge from '#/components/PulseBadge'
import AnimatedActivationBanner from '#/components/AnimatedActivationBanner'
import AnimatedToast from '#/components/AnimatedToast'
import { seo } from '#/lib/seo'
import type { License, User } from '#/lib/api'

export const Route = createFileRoute('/dashboard')({
  head: () => seo({
    title: 'Dashboard -- Daemon8',
    description: 'Manage your Daemon8 Pro subscription and license.',
    path: '/dashboard',
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    verify: (search.verify as string) || undefined,
    checkout: (search.checkout as string) || undefined,
    session_id: (search.session_id as string) || undefined,
  }),
  // Make the loader re-run when checkout or session_id search params change
  // so the post-Stripe redirect triggers the re-verify call server-side.
  loaderDeps: ({ search }: { search: { checkout?: string; session_id?: string } }) => ({
    checkout: search.checkout,
    session_id: search.session_id,
  }),
  loader: async ({ deps }: {
    deps: { checkout?: string; session_id?: string }
  }): Promise<{
    session: User | null
    licenses: License[]
    apiBase: string
    activationStatus?: 'success' | 'pending'
    activatedLicense?: License
  }> => {
    // /dashboard is a public route in v2 — unauthenticated visitors see the
    // download + upgrade view rather than being redirected to /login.
    const [session, apiBase] = await Promise.all([getSession(), getApiBaseUrl()])
    if (!session) return { session: null, licenses: [], apiBase }

    // Post-checkout activation: Stripe redirects back with ?checkout=success&session_id=xxx.
    // Call re-verify server-side to get the freshly-created license. On failure, return
    // 'pending' — the component renders a retry UI rather than throwing.
    if (deps.checkout === 'success' && deps.session_id) {
      let activationStatus: 'success' | 'pending' = 'pending'
      let activatedLicense: License | undefined
      try {
        const license = await reVerifyLicense({ data: { sessionId: deps.session_id } })
        activationStatus = 'success'
        activatedLicense = license
      } catch {
        activationStatus = 'pending'
      }
      const licenses = await getLicenses()
      return { session, licenses, apiBase, activationStatus, activatedLicense }
    }

    const licenses = await getLicenses()
    return { session, licenses, apiBase }
  },
  component: DashboardPage,
})

// Top-level dispatch: route to the appropriate view based on auth + license state.
function DashboardPage() {
  const { session, licenses, apiBase, activationStatus, activatedLicense } = Route.useLoaderData()

  if (!session) {
    return <UnauthenticatedView />
  }

  return (
    <AuthenticatedDashboard
      session={session}
      licenses={licenses}
      apiBase={apiBase}
      activationStatus={activationStatus}
      activatedLicense={activatedLicense}
    />
  )
}

// ─── Unauthenticated ─────────────────────────────────────────────────────────

function UnauthenticatedView() {
  return (
    <div className="da-dashboard da-dashboard--public">
      <header className="da-dashboard-header">
        <div className="da-dashboard-header__inner">
          <a href="/" className="da-dashboard-header__brand">
            <img src="/wordmark.svg" alt="Daemon8" className="da-header__logo-img" />
          </a>
          <div className="da-dashboard-header__user">
            <a href="/login" className="da-btn da-btn--ghost" style={{ fontSize: '0.875rem' }}>Sign in</a>
          </div>
        </div>
      </header>
      <main className="da-dashboard-body">
        <div className="da-hex-card" style={{ textAlign: 'center', maxWidth: '520px', margin: '0 auto' }}>
          <div className="da-section__label" style={{ marginBottom: '0.5rem' }}>Get Started</div>
          <h1 className="da-section__heading" style={{ marginBottom: '0.75rem' }}>Get started with Daemon8</h1>
          <p className="da-hex-card__body" style={{ marginBottom: '1.75rem' }}>
            Download and run — no account needed. Free includes application telemetry for every AI agent.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href="/install" className="da-btn da-btn--primary">Download Daemon8</a>
            <a href="/login" className="da-btn da-btn--ghost">Sign in</a>
          </div>
          <p style={{ marginTop: '1.25rem', fontSize: '0.8125rem', color: 'var(--da-muted)' }}>
            Already Pro? Sign in to manage your subscription.
          </p>
        </div>
      </main>
    </div>
  )
}

// ─── Authenticated shell ─────────────────────────────────────────────────────

function AuthenticatedDashboard({ session, licenses, apiBase, activationStatus, activatedLicense }: {
  session: User
  licenses: License[]
  apiBase: string
  activationStatus?: 'success' | 'pending'
  activatedLicense?: License
}) {
  const { verify, session_id } = Route.useSearch()
  const doSignOut = useServerFn(signOut)
  const doResendVerification = useServerFn(resendVerification)
  const [passwordSet, setPasswordSet] = useState(session.has_password)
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

  return (
    <div className={`da-dashboard${licenses.length === 0 ? ' da-dashboard--free' : ''}`}>
      {showPasswordModal && (
        <SetPasswordModal
          onComplete={() => {
            setPasswordSet(true)
            setShowPasswordModal(false)
          }}
          onSkip={() => setShowPasswordModal(false)}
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
        <AnimatedToast className="da-verify-toast">
          Email verified successfully.
          <button onClick={() => setVerifyToast(false)} className="da-verify-toast__close" aria-label="Dismiss">x</button>
        </AnimatedToast>
      )}

      {activationStatus === 'success' && activatedLicense && (
        <ProActivationBannerSuccess license={activatedLicense} />
      )}
      {activationStatus === 'pending' && (
        <ProActivationBannerPending sessionId={session_id} />
      )}

      {licenses.length === 0
        ? <FreeDashboard apiBase={apiBase} emailVerified={session.email_verified} />
        : <ProDashboard
            session={session}
            licenses={licenses}
            apiBase={apiBase}
            passwordSet={passwordSet}
            onSetPassword={() => setShowPasswordModal(true)}
          />
      }
    </div>
  )
}

// ─── Free tier view (authenticated, no licenses) ─────────────────────────────

function FreeDashboard({ apiBase, emailVerified }: { apiBase: string; emailVerified: boolean }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleUpgrade() {
    if (!emailVerified) {
      setError('Verify your email before upgrading.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${apiBase}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({}),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'Checkout failed.')
        setLoading(false)
        return
      }
      const data = await res.json()
      if (data.url) window.location.href = data.url
    } catch {
      setError('Checkout failed.')
      setLoading(false)
    }
  }

  return (
    <main className="da-dashboard-body">
      <div className="da-hex-card" style={{ textAlign: 'center', maxWidth: '520px', margin: '0 auto' }}>
        <div className="da-section__label" style={{ marginBottom: '0.5rem' }}>Free Plan</div>
        <h1 className="da-section__heading" style={{ marginBottom: '0.75rem' }}>Daemon8 Free</h1>
        <p className="da-hex-card__body" style={{ marginBottom: '1.75rem' }}>
          Application telemetry is active. Upgrade to Pro for browser console, network inspection, and device observation.
        </p>
        <button
          onClick={handleUpgrade}
          disabled={loading}
          className="da-btn da-btn--primary"
        >
          {loading ? 'Redirecting...' : 'Upgrade to Pro — $100/year'}
        </button>
        {error && <div className="da-auth-error" style={{ marginTop: '0.75rem' }}>{error}</div>}
      </div>
    </main>
  )
}

// ─── Pro tier view (authenticated, has licenses) ─────────────────────────────

function ProDashboard({ session, licenses, apiBase, passwordSet, onSetPassword }: {
  session: User
  licenses: License[]
  apiBase: string
  passwordSet: boolean
  onSetPassword: () => void
}) {
  const activeCount = licenses.filter(l => l.status === 'active').length
  const boundCount = licenses.filter(l => l.machine_id).length
  const expiringCount = licenses.filter(l => l.status === 'expiring').length

  return (
    <main className="da-dashboard-body">
      <div className="da-dashboard-top">
        <div>
          <div className="da-section__label">License Management</div>
          <h1 className="da-section__heading" style={{ marginBottom: '0.25rem' }}>Your Licenses</h1>
          <p className="da-hex-card__body" style={{ marginBottom: 0 }}>Manage device bindings and download the latest release.</p>
        </div>
        <div className="da-dashboard-top__actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.5rem' }}>
          {!passwordSet && (
            <button onClick={onSetPassword} className="da-pw-indicator">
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
        <DashStat label="Expiring" value={expiringCount} accent="warn" />
      </div>

      <div className="da-dashboard-licenses">
        {licenses.map((lic) => (
          <LicenseCard key={lic.id} license={lic} apiBase={apiBase} emailVerified={session.email_verified} />
        ))}
      </div>
    </main>
  )
}

// ─── License card ─────────────────────────────────────────────────────────────

// Status configuration: maps the backend status field to display strings and
// CSS class names. CANVAS styles these classes; we only assign them here.
const STATUS_CONFIG = {
  active:   { label: 'Active',   badgeMod: 'da-lic-badge--active da-status-active' },
  expiring: { label: 'Expiring', badgeMod: 'da-lic-badge--warn da-status-expiring' },
  past_due: { label: 'Past Due', badgeMod: 'da-lic-badge--expired da-status-past-due' },
  expired:  { label: 'Expired',  badgeMod: 'da-lic-badge--expired da-status-expired' },
} as const

function LicenseCard({ license, apiBase, emailVerified }: { license: License; apiBase: string; emailVerified: boolean }) {
  const [showKey, setShowKey] = useState(false)
  const [deactivated, setDeactivated] = useState(false)
  const [deactivating, setDeactivating] = useState(false)
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false)
  const [checkingOut, setCheckingOut] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState('')
  const [managing, setManaging] = useState(false)
  const doDeactivate = useServerFn(deactivateLicense)
  const doRemoveLicense = useServerFn(removeLicense)
  const router = useRouter()

  const { status, days_remaining } = license
  const isCancelled = !!license.cancelled_at
  const isInstalled = !!license.activated_at
  const isRunning = !!license.last_verified_at && !isStale(license.last_verified_at)
  const isStaleVerification = !!license.last_verified_at && isStale(license.last_verified_at)

  const { label: statusLabel, badgeMod: statusMod } = STATUS_CONFIG[status] ?? STATUS_CONFIG.active
  const keyDisplay = showKey ? license.id : obscure(license.id)

  // Derive the "Expires" meta accent from status — no date arithmetic needed.
  const expiresAccent =
    status === 'expired' || status === 'past_due' ? 'error' :
    status === 'expiring' ? 'warn' :
    undefined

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

  // Used for expired resubscribe and (legacy) checkout flows.
  async function handleCheckout() {
    if (!emailVerified) {
      setCheckoutError('Verify your email before upgrading.')
      return
    }
    setCheckingOut(true)
    setCheckoutError('')
    try {
      const res = await fetch(`${apiBase}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({}),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setCheckoutError(data.error ?? 'Checkout failed.')
        setCheckingOut(false)
        return
      }
      const data = await res.json()
      if (data.url) window.location.href = data.url
    } catch {
      setCheckoutError('Checkout failed.')
      setCheckingOut(false)
    }
  }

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
        {/* past_due badge gets a one-shot GSAP pulse via PulseBadge to draw
            attention — payment failure requires immediate action. */}
        {status === 'past_due' ? (
          <PulseBadge className={`da-lic-badge ${statusMod}`}>{statusLabel}</PulseBadge>
        ) : (
          <span className={`da-lic-badge ${statusMod}`}>{statusLabel}</span>
        )}
      </div>

      {/* Status body: communicates subscription state in plain language. */}
      <p className="da-lic-card__status-body">
        {status === 'active' && 'Browser and device observation is active.'}
        {status === 'expiring' && `Your subscription expires in ${days_remaining} days. Renew to keep browser and device observation.`}
        {status === 'past_due' && `We couldn't process your payment. Update your payment method within ${days_remaining} days or browser and device observation will be disabled.`}
        {status === 'expired' && 'Your Pro subscription has expired. Browser and device observation is no longer active. Resubscribe to restore Pro features.'}
      </p>

      <div className="da-lic-card__meta">
        <MetaItem label="Machine" value={license.machine_id ? truncate(license.machine_id, 14) : 'Unbound'} dim={!license.machine_id} />
        <MetaItem label="Activated" value={license.activated_at ? fmtDate(license.activated_at) : 'Not yet'} />
        <MetaItem label="Expires" value={fmtDate(license.expires_at)} accent={expiresAccent} />
        <MetaItem label="Last seen" value={license.last_verified_at ? fmtRelative(license.last_verified_at) : 'Never'} dim={!license.last_verified_at} />
      </div>

      {!deactivated && status !== 'expired' && (
        <DaemonStatus isInstalled={isInstalled} isRunning={isRunning} isStale={isStaleVerification} />
      )}

      <div className="da-lic-card__actions">
        {/* Status-based primary CTA */}
        {status === 'active' && license.stripe_subscription_id && (
          <button onClick={handleManageSubscription} disabled={managing} className="da-btn da-btn--ghost"
            style={{ fontSize: '0.75rem', minHeight: '32px', padding: '0 1rem' }}>
            {managing ? 'Redirecting...' : 'Manage Subscription'}
          </button>
        )}

        {status === 'expiring' && (
          <button onClick={handleManageSubscription} disabled={managing} className="da-btn da-btn--ghost"
            style={{ fontSize: '0.75rem', minHeight: '32px', padding: '0 1rem' }}>
            {managing ? 'Redirecting...' : 'Renew Subscription'}
          </button>
        )}

        {status === 'past_due' && (
          <button onClick={handleManageSubscription} disabled={managing} className="da-btn da-btn--primary"
            style={{ fontSize: '0.75rem', minHeight: '32px', padding: '0 1rem', marginBottom: '0.5rem' }}>
            {managing ? 'Redirecting...' : 'Update Payment Method'}
          </button>
        )}

        {status === 'expired' && (
          <button onClick={handleCheckout} disabled={checkingOut} className="da-btn da-btn--primary"
            style={{ fontSize: '0.75rem', minHeight: '32px', padding: '0 1rem', marginBottom: '0.5rem' }}>
            {checkingOut ? 'Redirecting...' : 'Resubscribe'}
          </button>
        )}

        {checkoutError && <div className="da-auth-error">{checkoutError}</div>}

        {/* Remove License: only available on active/expiring, not past_due/expired */}
        {(status === 'active' || status === 'expiring') && !isCancelled && (
          <button onClick={handleRemoveLicense} disabled={removing}
            className="da-btn da-btn--ghost da-btn--danger" style={{ fontSize: '0.8125rem' }}>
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
          <button onClick={() => setConfirmingDeactivate(true)}
            className="da-btn da-btn--ghost da-btn--danger" style={{ fontSize: '0.8125rem' }}>
            Deactivate Device
          </button>
        )}

        {confirmingDeactivate && (
          <div className="da-confirm-inline">
            <span className="da-confirm-inline__text">Unbind this license from the machine?</span>
            <button onClick={handleDeactivate} disabled={deactivating} className="da-btn da-btn--danger"
              style={{ fontSize: '0.75rem' }}>
              {deactivating ? 'Deactivating...' : 'Confirm'}
            </button>
            <button onClick={() => setConfirmingDeactivate(false)} className="da-btn da-btn--ghost"
              style={{ fontSize: '0.75rem' }}>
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

      {!deactivated && status !== 'expired' && (
        isRunning
          ? <CollapsibleInstall licenseId={license.id} />
          : <InstallSnippet licenseId={license.id} />
      )}

      {!deactivated && status !== 'expired' && isInstalled && (
        <AgentSetup />
      )}
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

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
    if (pw.length < 8) { setError('Password must be at least 8 characters.'); return }
    if (pw !== confirm) { setError('Passwords do not match.'); return }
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
            <input id="new-pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)}
              placeholder="At least 8 characters" required minLength={8} className="da-auth-input" />
          </div>
          <div className="da-auth-field">
            <label className="da-auth-field__label" htmlFor="confirm-pw">Confirm Password</label>
            <input id="confirm-pw" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm your password" required className="da-auth-input" />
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
    if (!emailVerified) { setError('Verify your email before purchasing.'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${apiBase}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({}),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'Checkout failed.')
        setLoading(false)
        return
      }
      const data = await res.json()
      if (data.url) window.location.href = data.url
    } catch {
      setError('Checkout failed.')
      setLoading(false)
    }
  }

  return (
    <div>
      <button onClick={handleClick} disabled={loading} className="da-btn da-btn--ghost da-dashboard-top__buy">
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
      <button className="da-collapsible-install__toggle" onClick={() => setExpanded((v) => !v)}>
        {expanded ? 'Hide install command' : 'Show install command'}
      </button>
      {expanded && <InstallSnippet licenseId={licenseId} />}
    </div>
  )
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

// ─── Pro activation banners ───────────────────────────────────────────────────

// Success: re-verify resolved a real license. Shows the key and config instructions.
// Wrapped in MOTION's AnimatedActivationBanner for the entrance animation.
function ProActivationBannerSuccess({ license }: { license: License }) {
  const [dismissed, setDismissed] = useState(false)
  const [copied, setCopied] = useState(false)
  if (dismissed) return null

  async function copyKey() {
    await navigator.clipboard.writeText(license.id)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <AnimatedActivationBanner>
      <div className="da-pro-activation-banner__inner">
        <div className="da-pro-activation-banner__content">
          <p className="da-pro-activation-banner__body">
            Pro activated! Add the license key below to your{' '}
            <a href="/install#config" className="da-pro-activation-banner__link">Daemon8 config file</a>
            {' '}and restart Daemon8 to unlock browser and device observation.
          </p>
          <div className="da-pro-activation-banner__key-row">
            <div className="da-section__label" style={{ marginBottom: '0.25rem' }}>Your license key:</div>
            <div className="da-lic-install__row">
              <code className="da-lic-install__cmd">{license.id}</code>
              <button className="da-lic-install__copy" onClick={copyKey} title="Copy key">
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
        </div>
        <button onClick={() => setDismissed(true)} className="da-pro-activation-banner__dismiss" aria-label="Dismiss">
          ×
        </button>
      </div>
    </AnimatedActivationBanner>
  )
}

// Pending: re-verify failed (Wave C not yet deployed, race condition, or network error).
// Degrades gracefully — offers a client-side retry rather than an error state.
function ProActivationBannerPending({ sessionId }: { sessionId?: string }) {
  const [dismissed, setDismissed] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [successLicense, setSuccessLicense] = useState<License | null>(null)
  const doReVerify = useServerFn(reVerifyLicense)

  if (dismissed) return null

  // Successful retry: swap out for the full success banner inline.
  if (successLicense) {
    return <ProActivationBannerSuccess license={successLicense} />
  }

  async function handleRetry() {
    if (!sessionId) return
    setRetrying(true)
    try {
      const license = await doReVerify({ data: { sessionId } })
      setSuccessLicense(license)
    } catch {
      setRetrying(false)
    }
  }

  return (
    <div className="da-pro-activation-banner da-pro-activation-banner--pending">
      <div className="da-pro-activation-banner__inner">
        <div className="da-pro-activation-banner__content">
          <p className="da-pro-activation-banner__body">
            Activation in progress — this usually takes a few seconds.
          </p>
          {sessionId && (
            <button
              onClick={handleRetry}
              disabled={retrying}
              className="da-btn da-btn--ghost"
              style={{ fontSize: '0.8125rem', marginTop: '0.5rem' }}
            >
              {retrying ? 'Checking...' : 'Check activation status'}
            </button>
          )}
        </div>
        <button onClick={() => setDismissed(true)} className="da-pro-activation-banner__dismiss" aria-label="Dismiss">
          ×
        </button>
      </div>
    </div>
  )
}

// ─── Utility functions ────────────────────────────────────────────────────────

function isStale(lastVerifiedAt: string) {
  return Date.now() - new Date(lastVerifiedAt).getTime() > 48 * 60 * 60 * 1000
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
