import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { sendMagicLink, getSession } from '#/lib/auth'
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
      setError(err instanceof Error ? err.message : 'failed to send')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="da-section" style={{ maxWidth: 420, margin: '0 auto', paddingTop: '6rem' }}>
      <h1 className="da-section__heading" style={{ fontSize: '1.8rem' }}>Sign In</h1>
      <p className="da-section__subhead" style={{ marginBottom: '2rem' }}>
        Enter the email you used to purchase Daemon8.
      </p>

      {sent ? (
        <div className="da-hex-card" style={{ textAlign: 'center' }}>
          <div className="da-hex-card__title">Check your email</div>
          <div className="da-hex-card__body">
            We sent a sign-in link to <strong>{email}</strong>.
            Click the link to access your dashboard.
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              background: 'var(--da-surface)',
              border: '1px solid var(--da-border)',
              borderRadius: '8px',
              color: 'var(--da-text)',
              fontSize: '1rem',
              marginBottom: '1rem',
              boxSizing: 'border-box',
            }}
          />
          {error && (
            <p style={{ color: 'var(--da-red, #f85149)', marginBottom: '1rem', fontSize: '0.875rem' }}>
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="da-btn da-btn--primary"
            style={{ width: '100%' }}
          >
            {loading ? 'Sending...' : 'Send Magic Link'}
          </button>
        </form>
      )}
    </main>
  )
}
