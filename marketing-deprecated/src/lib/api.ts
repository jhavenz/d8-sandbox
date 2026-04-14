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
  cancelled_at: string | null
  activated_at: string | null
  last_verified_at: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  // Wave B: backend now returns status + days_remaining in every license response.
  // These are the authoritative source of truth for UI rendering — do not derive
  // status from expires_at or other date fields.
  status: 'active' | 'expiring' | 'expired' | 'past_due'
  days_remaining: number | null
}

function forwardCookie(request: Request): HeadersInit {
  const cookie = request.headers.get('cookie')
  return cookie ? { Cookie: cookie } : {}
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  // VerifyOrigin middleware requires this header on mutating requests; Node's fetch doesn't set it automatically.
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

// SSRF guard for the verify-email flow: only allow relative paths under /api/auth/verify-email/.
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

export async function getUserLicenses(request: Request): Promise<License[]> {
  const res = await apiFetch('/api/licenses', { headers: forwardCookie(request) })
  if (!res.ok) return []
  return res.json()
}

// Re-verify a license against the backend, returning a freshly-computed status.
// Use licenseId when you know it (e.g. force-refresh from the dashboard).
// Use sessionId to resolve the license from a Stripe checkout session — this is
// the post-checkout activation path where we don't yet know which license was created.
// Exactly one of licenseId or sessionId must be provided.
export async function reVerifyLicense(
  { licenseId, sessionId }: { licenseId?: string; sessionId?: string },
  request: Request,
): Promise<License> {
  if (!licenseId && !sessionId) {
    throw new Error('reVerifyLicense requires licenseId or sessionId')
  }
  const path = licenseId
    ? `/api/licenses/${encodeURIComponent(licenseId)}/re-verify`
    : `/api/licenses/re-verify?session_id=${encodeURIComponent(sessionId!)}`

  const res = await apiFetch(path, {
    method: 'POST',
    headers: forwardCookie(request),
  })
  if (!res.ok) throw new Error('re-verify failed')
  return res.json()
}

export async function deactivateLicense(licenseId: string, request: Request): Promise<boolean> {
  const res = await apiFetch(`/api/licenses/${encodeURIComponent(licenseId)}/deactivate`, {
    method: 'POST',
    headers: forwardCookie(request),
  })
  return res.ok
}

export async function removeLicense(licenseId: string, request: Request): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch(`/api/licenses/${encodeURIComponent(licenseId)}/remove`, {
    method: 'POST',
    headers: forwardCookie(request),
  })
  if (res.ok) return { ok: true }
  const data = await res.json().catch(() => ({}))
  return { ok: false, error: data.error ?? 'Failed to remove license.' }
}

