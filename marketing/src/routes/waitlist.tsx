import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Daemon8Icon } from '#/components/Daemon8Logo'
import { getApiBaseUrl } from '#/lib/auth'

export const Route = createFileRoute('/waitlist')({
  loader: async () => {
    const apiBase = await getApiBaseUrl()
    return { apiBase }
  },
  component: WaitlistPage,
})

function WaitlistPage() {
  const { apiBase } = Route.useLoaderData()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`${apiBase}/api/waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError((data as { error?: string }).error ?? 'Something went wrong. Try again.')
      } else {
        setSubmitted(true)
      }
    } catch {
      setError('Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="da-waitlist">
      <div className="da-hero__glow" aria-hidden="true" />
      <div className="da-hero__glow da-hero__glow--green" aria-hidden="true" />

      <div className="da-waitlist__inner">
        <div className="da-waitlist__logo">
          <Daemon8Icon size={52} />
        </div>

        {submitted ? (
          <>
            <h1 className="da-waitlist__heading">Check your inbox.</h1>
            <p className="da-waitlist__sub">
              We sent a confirmation link to <strong>{email}</strong>.
              Click it to confirm your spot on the waitlist.
            </p>
          </>
        ) : (
          <>
            <h1 className="da-waitlist__heading">Coming to more platforms.</h1>
            <p className="da-waitlist__sub">
              Daemon8 is available on macOS today. Enter your email and
              we&rsquo;ll notify you when it lands on your platform.
            </p>

            <form className="da-waitlist__form" onSubmit={handleSubmit}>
              <input
                type="email"
                className="da-waitlist__input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                autoFocus
              />
              <button
                type="submit"
                className="da-btn da-btn--primary"
                disabled={loading}
              >
                {loading ? 'Sending\u2026' : 'Notify me'}
              </button>
            </form>

            {error && <p className="da-waitlist__error">{error}</p>}
          </>
        )}

        <a href="https://daemon8.ai" className="da-waitlist__back">
          daemon8.ai
        </a>
      </div>
    </div>
  )
}
ame="da-waitlist__back">
          daemon8.ai
        </a>
      </div>
    </div>
  )
}
