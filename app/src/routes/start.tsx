import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSession } from '#/lib/server'
import { StartPage } from '#/components/StartPage'

export const Route = createFileRoute('/start')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] }),
  loader: async () => {
    const user = await getSession()
    if (user?.email_verified) throw redirect({ to: '/dashboard' })
    const apiBase = process.env.NODE_ENV === 'production' ? '' : (process.env.LARAVEL_API_URL ?? '')
    return { apiBase }
  },
  component: StartPage,
})
