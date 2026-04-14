import { useState, useEffect } from 'react'
import { Link } from '@tanstack/react-router'
import { Wordmark } from './Wordmark'
import { CopyButton } from './CopyButton'
import { Footer } from './Footer'
import { Mail, CheckCircle } from 'lucide-react'
import { registerWithEmailFn, getSession, getFreeLicenseFn, getApiBaseUrl, resendVerificationFn } from '#/lib/server'

type Step = 'signup' | 'verify' | 'install'

export function StartPage() {
  const [step, setStep] = useState<Step>('signup')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [freeLicenseId, setFreeLicenseId] = useState<string | null>(null)
  const [apiBase, setApiBase] = useState('')
  const [resendSent, setResendSent] = useState(false)

  useEffect(() => {
    getApiBaseUrl().then(setApiBase)
  }, [])

  const installCmd = freeLicenseId
    ? `curl -fsSL https://daemon8.ai/install/${freeLicenseId} | sh`
    : 'curl -fsSL https://daemon8.ai/install/YOUR_KEY | sh'

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    setError('')
    try {
      const result = await registerWithEmailFn({ data: { email } })
      if (result.status === 'exists') {
        window.location.href = '/login'
        return
      }
      setStep('verify')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleAuth = () => {
    if (apiBase) window.location.href = `${apiBase}/api/auth/google`
  }

  const handleGithubAuth = () => {
    if (apiBase) window.location.href = `${apiBase}/api/auth/github`
  }

  const handleVerified = async () => {
    setLoading(true)
    try {
      const user = await getSession()
      if (user && user.email_verified) {
        const license = await getFreeLicenseFn()
        if (license) setFreeLicenseId(license.id)
        setStep('install')
      } else {
        setError('Email not yet verified. Please check your inbox and click the verification link.')
      }
    } catch {
      setError('Could not verify session. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-d8-border h-16 flex items-center px-4">
        <div className="mx-auto max-w-[720px] w-full flex items-center justify-between">
          <Link to="/"><Wordmark size="sm" /></Link>
          <Link to="/login" className="text-[13px] text-d8-text-muted hover:text-d8-text transition-colors duration-200">Already have an account? Sign in</Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-[560px] w-full">
          {/* Progress indicator */}
          <div className="flex items-center gap-2 mb-8">
            {[
              { label: 'Sign Up', key: 'signup' },
              { label: 'Verify', key: 'verify' },
              { label: 'Install', key: 'install' },
            ].map((s, i) => {
              const isActive = s.key === step
              const isDone = (step === 'verify' && i === 0) || (step === 'install' && i < 2)
              return (
                <div key={s.key} className="flex items-center gap-2 flex-1">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] border transition-colors duration-200 ${
                    isDone ? 'bg-d8-primary border-d8-primary text-d8-bg' :
                    isActive ? 'border-d8-primary text-d8-primary' :
                    'border-d8-border text-d8-text-muted'
                  }`} style={{ fontWeight: 600 }}>
                    {isDone ? <CheckCircle size={14} /> : i + 1}
                  </div>
                  <span className={`text-[12px] tracking-[0.05em] ${isActive || isDone ? 'text-d8-text' : 'text-d8-text-muted'}`} style={{ fontWeight: 500 }}>{s.label}</span>
                  {i < 2 && <div className={`flex-1 h-px ${isDone ? 'bg-d8-primary' : 'bg-d8-border'}`} />}
                </div>
              )
            })}
          </div>

          {/* Step 1: Signup */}
          {step === 'signup' && (
            <>
              <p className="text-[13px] text-d8-primary tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>FREE FOREVER</p>
              <h1 className="text-[32px] md:text-[44px] text-d8-text tracking-[-0.02em] mb-4">Get started with Daemon8</h1>
              <p className="text-[16px] text-d8-text-muted leading-relaxed mb-8">
                Create your account to get started with Daemon8. After verifying your
                email, you will get the install command tied to your account.
              </p>

              <div className="space-y-3 mb-4">
                <button onClick={handleGoogleAuth} className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-d8-border-bright rounded-[4px] bg-d8-surface-2 text-d8-text text-[14px] hover:bg-d8-surface-3 transition-colors duration-200" style={{ fontWeight: 500 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                  Continue with Google
                </button>
                <button onClick={handleGithubAuth} className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-d8-border-bright rounded-[4px] bg-d8-surface-2 text-d8-text text-[14px] hover:bg-d8-surface-3 transition-colors duration-200" style={{ fontWeight: 500 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="text-d8-text">
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
                  </svg>
                  Continue with GitHub
                </button>
              </div>

              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-d8-border" />
                <span className="text-[12px] text-d8-text-muted">or sign up with email</span>
                <div className="flex-1 h-px bg-d8-border" />
              </div>

              <form onSubmit={handleSignup} className="space-y-3">
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  className="w-full px-4 h-12 bg-d8-surface-2 border border-d8-border-bright rounded-[4px] text-d8-text text-[14px] placeholder:text-d8-text-muted/50 focus:outline-none focus:border-d8-primary transition-colors duration-200"
                />
                {error && <p className="text-[13px] text-d8-error">{error}</p>}
                <button type="submit" disabled={loading} className="w-full px-4 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200 disabled:opacity-50" style={{ fontWeight: 600 }}>
                  {loading ? 'Creating...' : 'Create Account'}
                </button>
              </form>
              <p className="mt-4 text-[13px] text-d8-text-muted text-center">No credit card required. Free forever.</p>
            </>
          )}

          {/* Step 2: Verify email */}
          {step === 'verify' && (
            <div className="text-center">
              <div className="w-14 h-14 mx-auto mb-6 rounded-full bg-d8-surface-2 border border-d8-border flex items-center justify-center">
                <Mail size={24} className="text-d8-primary" />
              </div>
              <h1 className="text-[32px] md:text-[44px] text-d8-text tracking-[-0.02em] mb-4">Verify your email</h1>
              <p className="text-[16px] text-d8-text-muted leading-relaxed mb-2">
                We sent a verification link to <span className="text-d8-text">{email}</span>.
              </p>
              <p className="text-[15px] text-d8-text-muted leading-relaxed mb-8">
                Click the link in your inbox to verify your email. Once verified, head to your dashboard to get your install command.
              </p>

              <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
                <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>WHY VERIFY?</p>
                <p className="text-[14px] text-d8-text-muted">Your install URL includes a token tied to your verified account. That keeps the setup flow attached to the right account context without making you manage the details by hand.</p>
              </div>

              {error && <p className="text-[13px] text-d8-error mb-4">{error}</p>}

              <button
                onClick={handleVerified}
                disabled={loading}
                className="px-6 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200 disabled:opacity-50"
                style={{ fontWeight: 600 }}
              >
                {loading ? 'Checking...' : "I've verified my email"}
              </button>
              <p className="mt-4 text-[13px] text-d8-text-muted">
                {resendSent ? (
                  <span className="text-d8-primary">Sent! Check your inbox.</span>
                ) : (
                  <>Didn't receive it?{' '}
                    <button
                      onClick={async () => {
                        await resendVerificationFn()
                        setResendSent(true)
                      }}
                      className="text-d8-primary hover:opacity-80 transition-opacity"
                    >
                      Resend verification email
                    </button>
                  </>
                )}
              </p>
            </div>
          )}

          {/* Step 3: Install */}
          {step === 'install' && (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-full bg-d8-primary/10 border border-d8-primary/30 flex items-center justify-center">
                  <CheckCircle size={16} className="text-d8-primary" />
                </div>
                <div>
                  <p className="text-[14px] text-d8-text" style={{ fontWeight: 500 }}>Email verified</p>
                  <p className="text-[13px] text-d8-text-muted">{email || 'dev@example.com'}</p>
                </div>
              </div>

              <h1 className="text-[32px] md:text-[44px] text-d8-text tracking-[-0.02em] mb-4">Install Daemon8</h1>
              <p className="text-[16px] text-d8-text-muted leading-relaxed mb-6">
                Copy your install command from your dashboard and paste it in your
                terminal. The installer detects your platform, verifies your account
                token, downloads the binary, and hands off to setup.
              </p>

              <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>
                macOS AND LINUX &mdash; APPLE SILICON, INTEL, x86_64, ARM64
              </p>
              <div className="border border-d8-border-bright rounded-[8px] bg-d8-surface-2 p-4 mb-2">
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-[13px] md:text-[14px] text-d8-text break-all">{installCmd}</code>
                  <CopyButton text={installCmd} />
                </div>
              </div>
              <p className="text-[12px] text-d8-text-muted mb-8">This command is unique to your account. Do not share it.</p>

              <div className="border-t border-d8-border pt-6 space-y-4">
                <div>
                  <p className="text-[14px] text-d8-text mb-1" style={{ fontWeight: 500 }}>After install</p>
                  <p className="text-[14px] text-d8-text-muted">Run <code className="font-mono text-d8-text text-[13px]">daemon8 setup</code> to write MCP configs for Claude Code, Cursor, and Windsurf.</p>
                </div>
                <div>
                  <p className="text-[14px] text-d8-text mb-1" style={{ fontWeight: 500 }}>Want more?</p>
                  <p className="text-[14px] text-d8-text-muted">
                    Go paid when you want agents to act through the same stream with{' '}
                    <Link to="/dashboard" className="text-d8-primary hover:opacity-80 transition-opacity">Pro &mdash; $100/year</Link>.
                  </p>
                </div>
                <div>
                  <p className="text-[14px] text-d8-text mb-1" style={{ fontWeight: 500 }}>Manage your account</p>
                  <p className="text-[14px] text-d8-text-muted">
                    Visit your <Link to="/dashboard" className="text-d8-primary hover:opacity-80 transition-opacity">dashboard</Link> to view your install command anytime, manage your plan, or go paid later.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
