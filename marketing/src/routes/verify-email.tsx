import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { useState, useEffect } from 'react'
import { Daemon8Icon } from '#/components/Daemon8Logo'
import { seo } from '#/lib/seo'
import * as api from '#/lib/api'

const doVerifyEmail = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { id, hash } = input as { id: string; hash: string }
    if (!id || !hash) throw new Error('Missing verification parameters')
    return { id, hash }
  })
  .handler(async ({ data: { id, hash } }) => {
    const request = getRequest()
    return api.verifyEmail(id, hash, request)
  })

const doResendVerification = createServerFn({ method: 'POST' }).handler(async () => {
  const request = getRequest()
  return api.resendVerificationEmail(request)
})

export const Route = createFileRoute('/verify-email')({
  head: () => seo({
    title: 'Verify Email -- Daemon8',
    description: 'Verify your Daemon8 email address.',
    path: '/verify-email',
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    id: (search.id as string) || undefined,
    hash: (search.hash as string) || undefined,
    verify_url: (search.verify_url as string) || undefined,
  }),
  component: VerifyEmailPage,
})

function VerifyEmailPage() {
  const { id, hash } = Route.useSearch()
  const hasParams = !!(id && hash)

  const [status, setStatus] = useState<'idle' | 'verifying' | 'verified' | 'error'>('idle')
  const [error, setError] = useState('')
  const [resent, setResent] = useState(false)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (hasParams && status === 'idle') {
      setStatus('verifying')
      doVerifyEmail({ data: { id: id!, hash: hash! } })
        .then((result) => {
          if (result.ok) {
            setStatus('verified')
            setTimeout(() => { window.location.href = '/dashboard' }, 3000)
          } else {
            setStatus('error')
            setError(result.error ?? 'Verification failed.')
          }
        })
        .catch((err) => {
          setStatus('error')
          setError(err instanceof Error ? err.message : 'Verification failed.')
        })
    }
  }, [hasParams, id, hash, status])

  async function handleResend() {
    setResending(true)
    try {
      await doResendVerification()
      setResent(true)
    } catch {
      setError('Failed to send verification email.')
    } finally {
      setResending(false)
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
          {status === 'verifying' && (
            <>
              <div className="da-section__label">Verifying</div>
              <h1 className="da-hex-card__title" style={{ fontSize: '1.25rem' }}>
                Checking your verification link...
              </h1>
            </>
          )}

          {status === 'verified' && (
            <>
              <div className="da-section__label" style={{ color: 'var(--da-green)' }}>Verified</div>
              <h1 className="da-hex-card__title" style={{ fontSize: '1.25rem' }}>
                Email verified
              </h1>
              <p className="da-hex-card__body">
                Redirecting to your dashboard...
              </p>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="da-section__label" style={{ color: 'var(--da-red, #f85149)' }}>Error</div>
              <h1 className="da-hex-card__title" style={{ fontSize: '1.25rem' }}>
                Verification failed
              </h1>
              <p className="da-hex-card__body">{error}</p>
              <button onClick={handleResend} disabled={resending || resent} className="da-btn da-btn--primary" style={{ marginTop: '1rem' }}>
                {resent ? 'Sent! Check your inbox.' : resending ? 'Sending...' : 'Resend verification email'}
              </button>
            </>
          )}

          {status === 'idle' && !hasParams && (
            <>
              <div className="da-section__label">Email Verification</div>
              <h1 className="da-hex-card__title" style={{ fontSize: '1.25rem' }}>
                Check your email
              </h1>
              <p className="da-hex-card__body">
                We sent a verification link to your email address.
                Click the link to verify your account.
              </p>
              <button onClick={handleResend} disabled={resending || resent} className="da-btn da-btn--ghost" style={{ marginTop: '1rem' }}>
                {resent ? 'Sent! Check your inbox.' : resending ? 'Sending...' : 'Resend verification email'}
              </button>
            </>
          )}
        </div>

        <div className="da-auth-footer">
          <a href="/dashboard" className="da-auth-back">&larr; Back to dashboard</a>
        </div>
      </div>
    </div>
  )
}
