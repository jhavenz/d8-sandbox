import { createContext, useContext } from 'react'
import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'

// Bots are treated as Mac so crawlers see the primary CTA, not the waitlist fallback.
export const detectMac = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest()
  const ua = request?.headers.get('user-agent') ?? ''
  if (/bot|crawl|spider|googlebot|bingbot|slurp|duckduckbot|facebookexternalhit|twitterbot/i.test(ua)) {
    return true
  }
  return /Macintosh|Mac OS X/.test(ua)
})

export interface PlatformInfo {
  isMac: boolean
}

export const PlatformContext = createContext<PlatformInfo>({ isMac: true })

export function usePlatform(): PlatformInfo {
  return useContext(PlatformContext)
}
