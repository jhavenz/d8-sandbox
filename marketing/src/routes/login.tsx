import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { sendMagicLink, getSession } from '#/lib/auth'
import { Daemon8Icon } from '#/components/Daemon8Logo'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/login')({
  head: () => seo({
    title: 'Sign In -- Daemon8',
    description: 'Sign in to manage your Daemon8 license.',
    path: '/login',
  }),
  loader: async () => {
    const session = await getSession()
    return { session }
  },
  component: LoginPage,
})

function LoginPage() {
  const { session } = Route.useLoaderData()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const sendLink = useServerFn(sendMagicLink)

  if (session) {
    navigate({ to: '/dashboard' })
    return null
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await sendLink({ data: { email } })
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send — please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="da-auth-shell">
      <div className="da-auth-wrap">
        {/* Logo */}
        <a href="/" className="da-auth-logo">
          <Daemon8Icon size={40} />
          <span className="da-auth-logo__wordmark">DAEMON<span>8</span></span>
        </a>

        <div className="da-hex-card da-auth-card">
          <div className="da-auth-card__header">
            <div className="da-section__label">Account Access</div>
            <h1 className="da-hex-card__title" style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>
              Sign In
            </h1>
            <p className="da-hex-card__body">
              Enter the email you used to purchase Daemon8. We'll send a sign-in link — no password needed.
            </p>
          </div>

          {sent ? (
            <div className="da-auth-sent">
              <div className="da-auth-sent__icon">
                {/* Envelope check */}
                <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="var(--da-green)" strokeWidth="1.5">
                  <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--da-green)', marginBottom: '0.5rem' }}>
                Link Sent
              </div>
              <p className="da-hex-card__body" style={{ textAlign: 'center' }}>
                Check <strong style={{ color: 'var(--da-text)' }}>{email}</strong> for your sign-in link.
                It expires in 1 hour.
              </p>
              <button
                onClick={() => { setSent(false); setEmail('') }}
                className="da-auth-resend"
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="da-auth-form">
              <div className="da-auth-field">
                <label className="da-auth-field__label" htmlFor="email">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="da-auth-input"
                />
              </div>

              {error && (
                <div className="da-auth-error">{error}</div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="da-btn da-btn--primary da-auth-submit"
              >
                {loading ? 'Sending...' : 'Send Sign-In Link'}
              </button>
            </form>
          )}
        </div>

        <div className="da-auth-footer">
          <a href="/" className="da-auth-back">
            ← Back to daemon8.ai
          </a>
          <span className="da-auth-footer__sep" />
          <a href="/#pricing" className="da-auth-back">
            Get a license
          </a>
        </div>
      </div>
    </div>
  )
}
