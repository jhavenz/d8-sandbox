const API_BASE = process.env.LARAVEL_API_URL!
const SITE_URL = process.env.SITE_URL!

export interface User {
  id: string
  email: string
  name: string | null
  avatar_url: string | null
  has_password: boolean
  email_verified: boolean
}

export interface License {
  id: string
  email: string
  machine_id: string | null
  created_at: string
  expires_at: string
  activated_at: string | null
  last_verified_at: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
}

function forwardCookie(request: Request): HeadersInit {
  const cookie = request.headers.get('cookie')
  return cookie ? { Cookie: cookie } : {}
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  // The backend's VerifyOrigin middleware rejects any mutating request
  // whose Origin doesn't match SITE_URL. Node's fetch does not set Origin
  // automatically, so we set it explicitly on every call.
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

// Auth

export async function getUser(request: Request): Promise<User | null> {
  const res = await apiFetch('/api/user', { headers: forwardCookie(request) })
  if (!res.ok) return null
  return res.json()
}

export async function destroySession(request: Request): Promise<void> {
  await apiFetch('/api/auth/logout', {
    method: 'POST',
    headers: forwardCookie(request),
  })
}

export async function setPassword(
  password: string,
  passwordConfirmation: string,
  currentPassword: string | undefined,
  request: Request,
): Promise<{ ok: boolean; error?: string }> {
  const body: Record<string, string> = {
    password,
    password_confirmation: passwordConfirmation,
  }
  if (currentPassword) body.current_password = currentPassword

  const res = await apiFetch('/api/auth/password', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: forwardCookie(request),
  })
  if (res.ok) return { ok: true }
  const data = await res.json().catch(() => ({}))
  return { ok: false, error: data.error ?? data.message ?? 'Failed to set password.' }
}

/**
 * Exported for testing. Returns true if `input` is a safe path to fetch
 * against the Laravel backend: must start with a single `/`, must not be
 * protocol-relative (`//host`), must not contain `..` segments, and must
 * route to the verify-email endpoint. Rejects everything else, including
 * full URLs (http://, https://, file://, etc.) that would let a crafted
 * verify_path query param become an SSRF vector.
 */
export function isSafeVerifyPath(input: string): boolean {
  if (typeof input !== 'string' || input.length === 0) return false
  if (!input.startsWith('/')) return false
  if (input.startsWith('//')) return false // protocol-relative
  if (input.includes('..')) return false // traversal
  // Parse the path safely with a dummy origin. If URL rejects it or the
  // parsed pathname doesn't match our expected prefix, bail out.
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

// Licenses

export async function getUserLicenses(request: Request): Promise<License[]> {
  const res = await apiFetch('/api/licenses', { headers: forwardCookie(request) })
  if (!res.ok) return []
  return res.json()
}

export async function deactivateLicense(licenseId: string, request: Request): Promise<boolean> {
  const res = await apiFetch(`/api/licenses/${encodeURIComponent(licenseId)}/deactivate`, {
    method: 'POST',
    headers: forwardCookie(request),
  })
  return res.ok
}
