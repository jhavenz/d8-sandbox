import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useMatchRoute,
} from '@tanstack/react-router'
import appCss from '#/styles/app.css?url'
import { StickyHeader } from '#/components/StickyHeader'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#0B1120' },
      { title: 'Daemon8 — Runtime Observation for AI Agents' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico' },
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
  const matchRoute = useMatchRoute()
  const isMarketing =
    matchRoute({ to: '/' }) ||
    matchRoute({ to: '/docs' }) ||
    matchRoute({ to: '/docs/$slug' }) ||
    matchRoute({ to: '/branding' }) ||
    matchRoute({ to: '/terms' }) ||
    matchRoute({ to: '/privacy' })

  return (
    <>
      {isMarketing && <StickyHeader />}
      <Outlet />
    </>
  )
}
