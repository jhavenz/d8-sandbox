import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSession } from '#/lib/server'
import { LoginPage } from '#/components/LoginPage'

export const Route = createFileRoute('/login')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] }),
  loader: async () => {
    const user = await getSession()
    if (user) throw redirect({ to: '/dashboard' })
    const apiBase = process.env.NODE_ENV === 'production' ? '' : (process.env.LARAVEL_API_URL ?? '')
    return { apiBase }
  },
  component: LoginPage,
})
