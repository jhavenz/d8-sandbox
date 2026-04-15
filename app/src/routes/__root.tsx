import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from '@tanstack/react-router'
import appCss from '#/styles/app.css?url'
import { jsonLd, organizationSchema, webSiteSchema, webApplicationSchema } from '#/lib/structured-data'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#0B1120' },
      { name: 'description', content: 'Scattered logs are still the norm. Daemon8 turns them into one local, durable, queryable stream for agents.' },
      { property: 'og:site_name', content: 'Daemon8' },
      { property: 'og:type', content: 'website' },
      { property: 'og:image', content: 'https://daemon8.ai/og-image.png' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:image', content: 'https://daemon8.ai/og-image.png' },
      jsonLd(organizationSchema()),
      jsonLd(webSiteSchema()),
      jsonLd(webApplicationSchema()),
      { title: 'Daemon8 — Runtime Observation for AI Agents' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.json' },
    ],
  }),
  shellComponent: RootShell,
  component: RootLayout,
})

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="bg-d8-bg text-d8-text font-sans antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function RootLayout() {
  return <Outlet />
}
