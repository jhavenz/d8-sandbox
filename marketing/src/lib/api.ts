const API_BASE = process.env.LARAVEL_API_URL!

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
  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...init?.headers,
    },
  })
}

export async function getUser(request: Request): Promise<{ id: string; email: string; name: string | null; avatar_url: string | null } | null> {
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
