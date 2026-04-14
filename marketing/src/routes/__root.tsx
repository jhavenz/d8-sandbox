import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { StickyHeader } from '../components/StickyHeader'

import { jsonLd, organizationSchema, webSiteSchema } from '../lib/structured-data'

import fontsCss from '../styles/fonts.css?url'
import themeCss from '../styles/theme.css?url'
import daemon8Css from '../styles/daemon8.css?url'

export const Route = createRootRoute({
  notFoundComponent: NotFound,
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#0D1117' },
      jsonLd(organizationSchema()),
      jsonLd(webSiteSchema()),
    ],
    links: [
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.json' },
      { rel: 'stylesheet', href: fontsCss },
      { rel: 'stylesheet', href: themeCss },
      { rel: 'stylesheet', href: daemon8Css },
    ],
  }),
  shellComponent: RootShell,
})

function NotFound() {
  return (
    <main style={{ textAlign: 'center', padding: '8rem 2rem' }}>
      <h1 style={{ fontSize: '4rem', fontWeight: 700, marginBottom: '1rem' }}>404</h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>
        This page doesn't exist.
      </p>
      <a href="/" style={{ color: 'var(--color-accent)' }}>Go home</a>
    </main>
  )
}

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        {/* Fonts self-hosted in public/fonts/, loaded via src/styles/fonts.css.
            External Google Fonts links removed — caused CORS/ORB errors during SSR. */}
      </head>
      <body>
        <StickyHeader />
        {children}
        <Scripts />
      </body>
    </html>
  )
}
