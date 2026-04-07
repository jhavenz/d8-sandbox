import { createContext, useContext } from 'react'
import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'

/**
 * Server-side user-agent sniff for macOS. Runs in the root route loader
 * so every page has `isMac` available at SSR time. Bots (Googlebot,
 * Bingbot, etc.) are treated as Mac so they see the primary CTA and
 * download page, not the "Join Mailing List" fallback.
 */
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
