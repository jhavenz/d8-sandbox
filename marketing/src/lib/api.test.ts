import { describe, expect, it } from 'vitest'
import { isSafeVerifyPath } from './api'

// SSRF defense: the verify-email flow reads `verify_path` from the
// query string and fetches it server-side. Anything that isn't a
// strict relative path to the verify-email endpoint must be rejected
// before the fetch so the SSR process can't be coerced into hitting
// arbitrary hosts (e.g. AWS/DO metadata services).
describe('isSafeVerifyPath', () => {
  describe('accepts legitimate verify-email paths', () => {
    it('accepts the standard signed path', () => {
      expect(
        isSafeVerifyPath('/api/auth/verify-email/01abc/def456?signature=xyz&expires=1234')
      ).toBe(true)
    })

    it('accepts paths with query params in any order', () => {
      expect(
        isSafeVerifyPath('/api/auth/verify-email/user123/hash?expires=1&signature=2')
      ).toBe(true)
    })
  })

  describe('rejects full URLs (the SSRF attack surface)', () => {
    it('rejects https URLs', () => {
      expect(isSafeVerifyPath('https://evil.example.com/api/auth/verify-email/1/2')).toBe(false)
    })

    it('rejects http URLs', () => {
      expect(isSafeVerifyPath('http://127.0.0.1:6379/')).toBe(false)
    })

    it('rejects AWS metadata endpoint', () => {
      expect(isSafeVerifyPath('http://169.254.169.254/latest/meta-data/')).toBe(false)
    })

    it('rejects DigitalOcean metadata endpoint', () => {
      expect(isSafeVerifyPath('http://169.254.169.254/metadata/v1.json')).toBe(false)
    })

    it('rejects file:// URLs', () => {
      expect(isSafeVerifyPath('file:///etc/passwd')).toBe(false)
    })

    it('rejects gopher:// URLs', () => {
      expect(isSafeVerifyPath('gopher://127.0.0.1:6379/_PING')).toBe(false)
    })
  })

  describe('rejects protocol-relative URLs', () => {
    it('rejects //host/path', () => {
      expect(isSafeVerifyPath('//evil.example.com/api/auth/verify-email/1/2')).toBe(false)
    })

    it('rejects //169.254.169.254', () => {
      expect(isSafeVerifyPath('//169.254.169.254/')).toBe(false)
    })
  })

  describe('rejects path traversal', () => {
    it('rejects ..', () => {
      expect(isSafeVerifyPath('/api/auth/verify-email/../../secret')).toBe(false)
    })

    it('rejects encoded traversal in segment', () => {
      expect(isSafeVerifyPath('/api/auth/verify-email/foo/..%2Fbar')).toBe(false)
    })
  })

  describe('rejects paths not targeting the verify-email endpoint', () => {
    it('rejects arbitrary API paths', () => {
      expect(isSafeVerifyPath('/api/user')).toBe(false)
    })

    it('rejects the stripe webhook', () => {
      expect(isSafeVerifyPath('/api/stripe/webhook')).toBe(false)
    })

    it('rejects root path', () => {
      expect(isSafeVerifyPath('/')).toBe(false)
    })

    it('rejects empty string', () => {
      expect(isSafeVerifyPath('')).toBe(false)
    })
  })

  describe('rejects non-string input', () => {
    it('rejects undefined', () => {
      // @ts-expect-error -- exercising runtime guard
      expect(isSafeVerifyPath(undefined)).toBe(false)
    })

    it('rejects null', () => {
      // @ts-expect-error -- exercising runtime guard
      expect(isSafeVerifyPath(null)).toBe(false)
    })

    it('rejects numbers', () => {
      // @ts-expect-error -- exercising runtime guard
      expect(isSafeVerifyPath(42)).toBe(false)
    })
  })
})
