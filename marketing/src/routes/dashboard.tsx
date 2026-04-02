import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { getSession, getLicenses } from '#/lib/auth'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/dashboard')({
  head: () => seo({
    title: 'Dashboard -- Daemon8',
    description: 'Manage your Daemon8 licenses and downloads.',
    path: '/dashboard',
  }),
  loader: async () => {
    const session = await getSession()
    if (!session) return { session: null, licenses: [] }
    const licenses = await getLicenses()
    return { session, licenses }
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

function DashboardPage() {
  const { session, licenses } = Route.useLoaderData()
  const navigate = useNavigate()

  if (!session) {
    navigate({ to: '/login' })
    return null
  }

  return (
    <main className="da-section" style={{ maxWidth: 720, margin: '0 auto', paddingTop: '4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="da-section__heading" style={{ fontSize: '1.8rem', marginBottom: 0 }}>Dashboard</h1>
        <span style={{ color: 'var(--da-muted)', fontSize: '0.875rem' }}>{session.email}</span>
      </div>

      {licenses.length === 0 ? (
        <div className="da-hex-card" style={{ textAlign: 'center' }}>
          <div className="da-hex-card__title">No licenses found</div>
          <div className="da-hex-card__body">
            No licenses are associated with {session.email}.
            <br />
            <a href="/#pricing" className="da-btn da-btn--primary" style={{ marginTop: '1rem', display: 'inline-block' }}>
              Get Daemon8
            </a>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {(licenses as License[]).map((lic) => (
            <LicenseCard key={lic.id} license={lic} />
          ))}
        </div>
      )}

      <div style={{ marginTop: '3rem' }}>
        <h2 className="da-section__heading" style={{ fontSize: '1.3rem' }}>Install</h2>
        <InstallInstructions />
      </div>
    </main>
  )
}

function LicenseCard({ license }: { license: License }) {
  const now = new Date().toISOString().split('T')[0]
  const isExpired = license.expires_at < now
  const isActive = !isExpired || !!license.stripe_subscription_id

  return (
    <div className="da-hex-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="da-hex-card__title" style={{ fontFamily: 'monospace' }}>{license.id}</div>
        <span style={{
          fontSize: '0.75rem',
          padding: '2px 8px',
          borderRadius: '4px',
          background: isActive ? 'rgba(126, 231, 135, 0.15)' : 'rgba(248, 81, 73, 0.15)',
          color: isActive ? 'var(--da-green)' : 'var(--da-red, #f85149)',
        }}>
          {isActive ? 'Active' : 'Expired'}
        </span>
      </div>
      <div className="da-hex-card__body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.875rem' }}>
          <div>
            <span style={{ color: 'var(--da-muted)' }}>Expires: </span>
            {license.expires_at}
          </div>
          <div>
            <span style={{ color: 'var(--da-muted)' }}>Activated: </span>
            {license.activated_at ? new Date(license.activated_at).toLocaleDateString() : 'Not yet'}
          </div>
          <div>
            <span style={{ color: 'var(--da-muted)' }}>Machine: </span>
            {license.machine_id ? `${license.machine_id.slice(0, 12)}...` : 'Unbound'}
          </div>
          <div>
            <span style={{ color: 'var(--da-muted)' }}>Subscription: </span>
            {license.stripe_subscription_id ? 'Active' : 'None'}
          </div>
        </div>
      </div>
    </div>
  )
}

function InstallInstructions() {
  const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.userAgent)
  const isWindows = typeof navigator !== 'undefined' && /Win/.test(navigator.userAgent)

  return (
    <div className="da-hex-card">
      <div className="da-hex-card__body" style={{ fontSize: '0.875rem' }}>
        {isWindows ? (
          <>
            <p style={{ marginBottom: '0.75rem', color: 'var(--da-muted)' }}>PowerShell:</p>
            <code style={{ display: 'block', padding: '0.75rem', background: 'var(--da-bg)', borderRadius: '6px', wordBreak: 'break-all' }}>
              irm https://daemon8.ai/install/YOUR_KEY.ps1 | iex
            </code>
          </>
        ) : (
          <>
            <p style={{ marginBottom: '0.75rem', color: 'var(--da-muted)' }}>{isMac ? 'macOS' : 'Linux'} Terminal:</p>
            <code style={{ display: 'block', padding: '0.75rem', background: 'var(--da-bg)', borderRadius: '6px', wordBreak: 'break-all' }}>
              curl -fsSL https://daemon8.ai/install/YOUR_KEY | sh
            </code>
          </>
        )}
        <p style={{ marginTop: '0.75rem', color: 'var(--da-muted)' }}>
          Replace <code>YOUR_KEY</code> with your license key above.
        </p>
      </div>
    </div>
  )
}
