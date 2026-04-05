import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { StickyHeader } from '../components/StickyHeader'

import fontsCss from '../styles/fonts.css?url'
import themeCss from '../styles/theme.css?url'
import daemon8Css from '../styles/daemon8.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    ],
    links: [
      { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'stylesheet', href: fontsCss },
      { rel: 'stylesheet', href: themeCss },
      { rel: 'stylesheet', href: daemon8Css },
    ],
  }),
  shellComponent: RootShell,
})

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body style={{ margin: 0, backgroundColor: 'var(--da-bg)' }}>
        <StickyHeader />
        {children}
        <Scripts />
      </body>
    </html>
  )
}
