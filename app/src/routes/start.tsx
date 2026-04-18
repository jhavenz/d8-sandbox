import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSession } from '#/lib/server'
import { StartPage } from '#/components/StartPage'
import { OAUTH_BASE } from '#/lib/api'

export const Route = createFileRoute('/start')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] }),
  loader: async () => {
    const user = await getSession()
    if (user?.email_verified) throw redirect({ to: '/dashboard' })
    return { apiBase: OAUTH_BASE }
  },
  component: StartPage,
})
