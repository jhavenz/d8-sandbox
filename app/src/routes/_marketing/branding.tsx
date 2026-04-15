import { createFileRoute } from '@tanstack/react-router'
import { BrandingPage } from '#/components/BrandingPage'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_marketing/branding')({
  head: () => {
    const s = seo({
      title: 'Branding',
      description: 'Daemon8 logo, wordmark, and brand assets.',
      path: '/branding',
    })
    return { title: s.title, meta: s.meta, links: s.links }
  },
  component: BrandingPage,
})
