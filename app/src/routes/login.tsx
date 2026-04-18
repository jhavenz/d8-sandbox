import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSession } from '#/lib/server'
import { LoginPage } from '#/components/LoginPage'
import { OAUTH_BASE } from '#/lib/api'

export const Route = createFileRoute('/login')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] }),
  loader: async () => {
    const user = await getSession()
    if (user) throw redirect({ to: '/dashboard' })
    return { apiBase: OAUTH_BASE }
  },
  component: LoginPage,
})
