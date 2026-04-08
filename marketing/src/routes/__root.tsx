import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { StickyHeader } from '../components/StickyHeader'
import { storeReferralCode } from '../lib/referral'
import { PlatformContext, detectMac } from '../lib/platform'
import { jsonLd, organizationSchema, webSiteSchema } from '../lib/structured-data'

import fontsCss from '../styles/fonts.css?url'
import themeCss from '../styles/theme.css?url'
import daemon8Css from '../styles/daemon8.css?url'

export const Route = createRootRoute({
  loader: async () => {
    const isMac = await detectMac()
    return { isMac }
  },
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#0D1117' },
      jsonLd(organizationSchema()),
      jsonLd(webSiteSchema()),
    ],
    links: [
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;400;500;1,300;400;500&family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Inconsolata:wght@200..900&display=swap',
      },
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.json' },
      { rel: 'stylesheet', href: fontsCss },
      { rel: 'stylesheet', href: themeCss },
      { rel: 'stylesheet', href: daemon8Css },
    ],
    scripts: [
      {
        src: 'https://cdn.usefathom.com/script.js',
        'data-site': 'SRTWCJTE',
        defer: true,
      },
    ],
  }),
  shellComponent: RootShell,
})

function RootShell({ children }: { children: React.ReactNode }) {
  const { isMac } = Route.useLoaderData()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const ref = params.get('ref')
    if (ref) storeReferralCode(ref.toUpperCase())
  }, [])

  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body style={{ margin: 0, backgroundColor: 'var(--da-bg)' }}>
        <PlatformContext.Provider value={{ isMac }}>
          <StickyHeader />
          {children}
        </PlatformContext.Provider>
        <Scripts />
      </body>
    </html>
  )
}
