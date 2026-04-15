import { createFileRoute } from '@tanstack/react-router'
import { LandingPage } from '#/components/LandingPage'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_marketing/')({
  head: () => {
    const s = seo({
      title: 'Daemon8',
      description: 'Runtime observation layer for AI coding agents. One log. All agents.',
      path: '/',
    })
    return { title: s.title, meta: s.meta, links: s.links }
  },
  component: LandingPage,
})
