// OAuth base URL for redirecting the browser to /api/auth/<provider>.
//
// Rule: one variable, one effect.
//   - Local dev: must be set (e.g. "http://localhost:8977") because the
//     frontend on :3000 and the backend on :8977 are different origins.
//     Relative URLs would hit Vite and 404.
//   - Production: MUST be empty. Caddy proxies /api/* to Laravel on the
//     same origin, so the browser uses relative URLs. Any non-empty value
//     here will send every OAuth click off-origin and break sign-in.
//
// Do NOT add a NODE_ENV-based fallback. Every time that's been tried,
// someone pastes the local value into prod and breaks sign-in. See
// CLAUDE.md §App Environment Rules and server-entry.js boot guard.
const API_BASE = process.env.LARAVEL_API_URL ?? ''
const OAUTH_BASE = process.env.OAUTH_BASE_URL ?? ''
const SITE_URL = process.env.SITE_URL ?? ''

export interface User {
  id: string
  email: string
  name: string | null
  avatar_url: string | null
  has_password: boolean
  email_verified: boolean
}

export interface Device {
  machine_id: string
  os: string
  os_version: string
  daemon_version: string
  last_seen_at: string
}

export interface License {
  id: string
  email: string
  tier: 'free' | 'pro'
  created_at: string
  expires_at: string | null
  cancelled_at: string | null
  last_verified_at: string | null
  status: 'active' | 'expiring' | 'expired' | 'past_due'
  days_remaining: number | null
}

function forwardCookie(request: Request): HeadersInit {
  const cookie = request.headers.get('cookie')
  return cookie ? { Cookie: cookie } : {}
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Origin: SITE_URL,
      ...init?.headers,
    },
  })
}

export async function getUser(request: Request): Promise<User | null> {
  try {
    const res = await apiFetch('/api/user', { headers: forwardCookie(request) })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export async function getUserLicenses(request: Request): Promise<License[]> {
  const res = await apiFetch('/api/licenses', { headers: forwardCookie(request) })
  if (!res.ok) throw new Error(`/api/licenses returned ${res.status}`)
  return res.json()
}

export async function getFreeLicense(request: Request): Promise<License | null> {
  const res = await apiFetch('/api/licenses/free', { headers: forwardCookie(request) })
  if (!res.ok) return null
  return res.json()
}

export async function getLicenseDevices(licenseId: string, request: Request): Promise<Device[]> {
  const res = await apiFetch(`/api/licenses/${encodeURIComponent(licenseId)}/devices`, {
    headers: forwardCookie(request),
  })
  if (!res.ok) return []
  return res.json()
}

export async function loginWithEmail(
  email: string,
  password: string,
  request: Request,
): Promise<{ user: User; setCookie: string | null }> {
  const res = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    headers: forwardCookie(request),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? data.message ?? 'Invalid credentials. Please try again.')
  }
  const user = await res.json()
  const setCookie = res.headers.get('set-cookie')
  return { user, setCookie }
}

export async function destroySession(request: Request): Promise<string | null> {
  const res = await apiFetch('/api/auth/logout', {
    method: 'POST',
    headers: forwardCookie(request),
  })
  return res.headers.get('set-cookie')
}

export async function registerWithEmail(email: string): Promise<{ status: 'created' | 'pending' | 'exists' }> {
  const res = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? data.message ?? 'Registration failed.')
  }
  return res.json()
}

export async function reVerifyLicense(
  { licenseId, sessionId }: { licenseId?: string; sessionId?: string },
  request: Request,
): Promise<License> {
  if (!licenseId && !sessionId) {
    throw new Error('reVerifyLicense requires licenseId or sessionId')
  }
  const path = licenseId
    ? `/api/licenses/${encodeURIComponent(licenseId)}/re-verify`
    : `/api/licenses/re-verify`

  const res = await apiFetch(path, {
    method: 'POST',
    body: sessionId ? JSON.stringify({ session_id: sessionId }) : undefined,
    headers: forwardCookie(request),
  })
  if (!res.ok) throw new Error('re-verify failed')
  return res.json()
}

export async function createStripeCheckout(request: Request): Promise<{ url: string }> {
  const res = await apiFetch('/api/stripe/checkout', {
    method: 'POST',
    headers: forwardCookie(request),
  })
  if (!res.ok) throw new Error('Failed to create checkout session')
  return res.json()
}

export async function createStripePortal(licenseId: string, request: Request): Promise<{ url: string }> {
  const res = await apiFetch('/api/stripe/portal', {
    method: 'POST',
    body: JSON.stringify({ license_id: licenseId }),
    headers: forwardCookie(request),
  })
  if (!res.ok) throw new Error('Failed to create portal session')
  return res.json()
}

export function isSafeVerifyPath(input: string): boolean {
  if (typeof input !== 'string' || input.length === 0) return false
  if (!input.startsWith('/')) return false
  if (input.startsWith('//')) return false
  if (input.includes('..')) return false
  try {
    const parsed = new URL(input, 'http://x.invalid')
    if (parsed.origin !== 'http://x.invalid') return false
    if (!parsed.pathname.startsWith('/api/auth/verify-email/')) return false
  } catch {
    return false
  }
  return true
}

export async function verifyEmailByPath(verifyPath: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSafeVerifyPath(verifyPath)) {
    return { ok: false, error: 'Invalid verification link.' }
  }
  const res = await fetch(`${API_BASE}${verifyPath}`, {
    headers: { Accept: 'application/json' },
  })
  if (res.ok) return { ok: true }
  const data = await res.json().catch(() => ({}))
  return { ok: false, error: data.error ?? 'Verification failed. The link may have expired.' }
}

export async function resendVerificationEmail(request: Request): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch('/api/auth/verify-email/resend', {
    method: 'POST',
    headers: forwardCookie(request),
  })
  if (res.ok) return { ok: true }
  const data = await res.json().catch(() => ({}))
  return { ok: false, error: data.error ?? data.message ?? 'Failed to send verification email.' }
}

export async function setPassword(
  password: string,
  passwordConfirmation: string,
  currentPassword: string | undefined,
  request: Request,
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch('/api/auth/password', {
    method: 'POST',
    body: JSON.stringify({
      password,
      password_confirmation: passwordConfirmation,
      ...(currentPassword ? { current_password: currentPassword } : {}),
    }),
    headers: forwardCookie(request),
  })
  if (res.ok) return { ok: true }
  const data = await res.json().catch(() => ({}))
  return { ok: false, error: data.error ?? data.message ?? 'Failed to set password.' }
}

export { API_BASE, OAUTH_BASE, SITE_URL }
