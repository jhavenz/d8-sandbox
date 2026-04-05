import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { getSession, getApiBaseUrl } from '#/lib/auth'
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
    if (session) throw redirect({ to: '/dashboard' })
    const authBase = await getApiBaseUrl()
    return { authBase }
  },
  component: LoginPage,
})

function LoginPage() {
  const { authBase } = Route.useLoaderData()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${authBase}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        credentials: 'include',
      })
      if (res.ok) {
        window.location.href = '/dashboard'
        return
      }
      const data = await res.json().catch(() => ({}))
      setError(data.error ?? 'Login failed.')
    } catch {
      setError('Connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="da-auth-shell">
      <div className="da-auth-wrap">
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
            <p className="da-auth-card__subtitle">
              Start your 7-day free trial. No credit card required.
            </p>
          </div>

          {/* OAuth -- primary sign-in path */}
          <div className="da-auth-oauth">
            <a href={`${authBase}/api/auth/google`} className="da-btn da-btn--oauth">
              <svg width={18} height={18} viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continue with Google
            </a>

            <a href={`${authBase}/api/auth/github`} className="da-btn da-btn--oauth">
              <svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              Continue with GitHub
            </a>
          </div>

          {/* Email/password -- for returning users who set a password */}
          {!showPassword ? (
            <div className="da-auth-divider da-auth-divider--expandable">
              <button
                type="button"
                className="da-auth-divider__toggle"
                onClick={() => setShowPassword(true)}
              >
                Sign in with email instead
              </button>
            </div>
          ) : (
            <>
              <div className="da-auth-divider">
                <span>or</span>
              </div>

              <form onSubmit={handleSubmit} className="da-auth-form">
                <div className="da-auth-field">
                  <label className="da-auth-field__label" htmlFor="email">Email</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoFocus
                    className="da-auth-input"
                  />
                </div>
                <div className="da-auth-field">
                  <label className="da-auth-field__label" htmlFor="password">Password</label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    required
                    className="da-auth-input"
                  />
                </div>

                {error && <div className="da-auth-error">{error}</div>}

                <button type="submit" disabled={loading} className="da-btn da-btn--primary da-auth-submit">
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            </>
          )}
        </div>

        <div className="da-auth-footer">
          <a href="/" className="da-auth-back">&larr; Back to daemon8.ai</a>
          <span className="da-auth-footer__sep" />
          <a href="/#pricing" className="da-auth-back">View pricing</a>
        </div>
      </div>
    </div>
  )
}
