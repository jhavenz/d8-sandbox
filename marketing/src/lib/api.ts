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

export interface ReferralStats {
  referral_code: string
  share_url: string
  signups_count: number
  conversions_count: number
  credits_earned_cents: number
  credits_pending_cents: number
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

export async function claimReferral(referralCode: string, request: Request): Promise<void> {
  await apiFetch('/api/referral/claim', {
    method: 'POST',
    body: JSON.stringify({ referral_code: referralCode }),
    headers: forwardCookie(request),
  })
}

export async function getReferralStats(request: Request): Promise<ReferralStats | null> {
  const res = await apiFetch('/api/referral', { headers: forwardCookie(request) })
  if (!res.ok) return null
  return res.json()
}
