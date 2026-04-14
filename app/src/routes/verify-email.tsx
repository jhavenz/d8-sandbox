import { createFileRoute } from '@tanstack/react-router'
import { verifyEmailFn } from '#/lib/server'

export const Route = createFileRoute('/verify-email')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] }),
  validateSearch: (search: Record<string, unknown>) => ({
    id: (search.id as string) || '',
    hash: (search.hash as string) || '',
    expires: (search.expires as string) || '',
    signature: (search.signature as string) || '',
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const { id, hash, expires, signature } = deps
    if (!id || !hash) {
      return { ok: false as const, error: 'Invalid verification link.' }
    }
    const verifyPath = `/api/auth/verify-email/${encodeURIComponent(id)}/${encodeURIComponent(hash)}?expires=${expires}&signature=${signature}`
    return verifyEmailFn({ data: { verifyPath } })
  },
  component: VerifyEmailPage,
})

function VerifyEmailPage() {
  const data = Route.useLoaderData()
  if (data.ok) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <p
            className="text-d8-primary text-[13px] tracking-[0.05em] mb-2"
            style={{ fontWeight: 500 }}
          >
            EMAIL VERIFIED
          </p>
          <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-4">
            You're all set
          </h1>
          <p className="text-[15px] text-d8-text-muted mb-6">
            Your email has been verified. Head to your dashboard to get your
            install command.
          </p>
          <a
            href="/dashboard"
            className="px-6 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] hover:opacity-90 transition-opacity"
            style={{ fontWeight: 600 }}
          >
            Go to Dashboard
          </a>
        </div>
      </div>
    )
  }
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center max-w-[420px]">
        <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-4">
          Verification failed
        </h1>
        <p className="text-[15px] text-d8-error mb-6">
          {data.error ?? 'The link may have expired. Request a new one from your dashboard.'}
        </p>
        <a
          href="/dashboard"
          className="text-d8-primary hover:opacity-80 transition-opacity text-[14px]"
        >
          Go to Dashboard
        </a>
      </div>
    </div>
  )
}
