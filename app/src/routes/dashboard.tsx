import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSession, getLicenses, getFreeLicenseFn } from '#/lib/server'
import { DashboardPage } from '#/components/DashboardPage'

export const Route = createFileRoute('/dashboard')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] }),
  validateSearch: (search: Record<string, unknown>): { checkout?: string; session_id?: string } => ({
    checkout: (search.checkout as string) || undefined,
    session_id: (search.session_id as string) || undefined,
  }),
  loader: async () => {
    const user = await getSession()
    if (!user) throw redirect({ to: '/login' })
    const [licenses, freeLicense] = await Promise.all([
      getLicenses(),
      getFreeLicenseFn(),
    ])
    return { user, licenses, freeLicense }
  },
  component: DashboardPage,
})
