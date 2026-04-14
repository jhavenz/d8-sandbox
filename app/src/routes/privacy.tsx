import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/privacy')({
  component: () => (
    <div className="min-h-screen max-w-[720px] mx-auto px-4 py-16">
      <h1 className="text-[32px] text-d8-text tracking-[-0.02em] mb-4">
        Privacy Policy
      </h1>
      <p className="text-d8-text-muted">Coming soon.</p>
    </div>
  ),
})
