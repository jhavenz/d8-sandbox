import * as ed from '@noble/ed25519'
import { sha512 } from '@noble/hashes/sha2.js'

ed.hashes.sha512 = (...m: Uint8Array[]) => sha512(ed.etc.concatBytes(...m))

const getPrivateKey = () =>
  Buffer.from(process.env.DAEMON8_LICENSE_PRIVATE_KEY!, 'base64')

export interface TokenPayload {
  key: string
  email: string
  expires: string
  machine: string
  valid_until: string
  server_time: string
}

export function signToken(payload: TokenPayload): string {
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload))
  const signature = ed.sign(payloadBytes, getPrivateKey())
  return (
    Buffer.from(payloadBytes).toString('base64') +
    '.' +
    Buffer.from(signature).toString('base64')
  )
}

export function generateLicenseKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = 'k_'
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  for (let i = 0; i < 24; i++) {
    result += chars[bytes[i] % chars.length]
  }
  return result
}

export function expiresOneYearFromNow(): string {
  const d = new Date()
  d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().split('T')[0]
}

export function expiresInDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}
