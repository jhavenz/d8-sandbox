const REF_KEY = 'd8_ref'
const REF_EXP_KEY = 'd8_ref_exp'
const REF_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

export function storeReferralCode(code: string): void {
  if (!/^[A-Z0-9]{8}$/.test(code)) return
  localStorage.setItem(REF_KEY, code)
  localStorage.setItem(REF_EXP_KEY, String(Date.now() + REF_TTL_MS))
}

export function getReferralCode(): string | null {
  try {
    const exp = parseInt(localStorage.getItem(REF_EXP_KEY) ?? '0')
    if (Date.now() > exp) return null
    return localStorage.getItem(REF_KEY) ?? null
  } catch {
    return null
  }
}

export function clearReferralCode(): void {
  try {
    localStorage.removeItem(REF_KEY)
    localStorage.removeItem(REF_EXP_KEY)
  } catch {
    // ignore
  }
}
