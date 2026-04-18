import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Wordmark } from './Wordmark'
import { loginWithEmailFn } from '#/lib/server'
import { Route } from '../routes/login'

export function LoginPage() {
  const { apiBase } = Route.useLoaderData()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleGoogleAuth = () => {
    window.location.href = `${apiBase}/api/auth/google`
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      await loginWithEmailFn({ data: { email, password } })
      window.location.href = '/dashboard'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="mb-8">
        <Link to="/"><Wordmark size="lg" /></Link>
      </div>
      <div className="w-full max-w-[420px] border border-d8-border rounded-[8px] bg-d8-surface-1 p-6 md:p-8">
        <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>ACCOUNT ACCESS</p>
        <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-1">Sign In</h1>
        <p className="text-[15px] text-d8-text-muted mb-6">Sign in to access your setup command and manage your account.</p>

        <button
          onClick={handleGoogleAuth}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-d8-border-bright rounded-[4px] bg-d8-surface-2 text-d8-text text-[14px] hover:bg-d8-surface-3 transition-colors duration-200"
          style={{ fontWeight: 500 }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
          Continue with Google
        </button>

        <button
          onClick={() => { window.location.href = `${apiBase}/api/auth/github` }}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-d8-border-bright rounded-[4px] bg-d8-surface-2 text-d8-text text-[14px] hover:bg-d8-surface-3 transition-colors duration-200 mt-2"
          style={{ fontWeight: 500 }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="text-d8-text">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
          </svg>
          Continue with GitHub
        </button>

        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-d8-border" />
          <span className="text-[12px] text-d8-text-muted">or</span>
          <div className="flex-1 h-px bg-d8-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full px-4 h-12 bg-d8-surface-2 border border-d8-border-bright rounded-[4px] text-d8-text text-[14px] placeholder:text-d8-text-muted/50 focus:outline-none focus:border-d8-primary transition-colors duration-200"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full px-4 h-12 bg-d8-surface-2 border border-d8-border-bright rounded-[4px] text-d8-text text-[14px] placeholder:text-d8-text-muted/50 focus:outline-none focus:border-d8-primary transition-colors duration-200"
          />
          {error && (
            error.toLowerCase().includes('no password') ? (
              <div className="rounded-[4px] border border-d8-border bg-d8-surface-2 px-3 py-2.5">
                <p className="text-[13px] text-d8-text-muted leading-relaxed">
                  No password set on this account. Use Google or GitHub above to sign in, then set a password from your dashboard.
                </p>
              </div>
            ) : (
              <p className="text-[13px] text-d8-error">{error}</p>
            )
          )}
          <button type="submit" className="w-full px-4 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>
            Sign In
          </button>
        </form>
      </div>
      <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 text-[13px] text-d8-text-muted">
        <Link to="/" className="hover:text-d8-text transition-colors duration-200">&larr; Back to daemon8.ai</Link>
        <span className="hidden sm:inline">|</span>
        <Link to="/start" className="hover:text-d8-text transition-colors duration-200">Create an account</Link>
        <span className="hidden sm:inline">|</span>
        <Link to="/" hash="pricing" className="hover:text-d8-text transition-colors duration-200">View pricing</Link>
      </div>
    </div>
  )
}
