import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import * as api from '#/lib/api'

export const getApiBaseUrl = createServerFn({ method: 'GET' }).handler(async () => {
  return process.env.NODE_ENV === 'production' ? '' : (process.env.LARAVEL_API_URL ?? '')
})

export const getSession = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest()
  return api.getUser(request)
})

export const getLicenses = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest()
  return api.getUserLicenses(request)
})

export const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  const request = getRequest()
  await api.destroySession(request)
  return { ok: true }
})

export const deactivateLicense = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { licenseId } = input as { licenseId: string }
    if (!licenseId || typeof licenseId !== 'string') throw new Error('license ID required')
    return { licenseId }
  })
  .handler(async ({ data: { licenseId } }) => {
    const request = getRequest()
    const ok = await api.deactivateLicense(licenseId, request)
    if (!ok) throw new Error('failed to deactivate license')
    return { ok: true }
  })

export const removeLicense = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { licenseId } = input as { licenseId: string }
    if (!licenseId || typeof licenseId !== 'string') throw new Error('license ID required')
    return { licenseId }
  })
  .handler(async ({ data: { licenseId } }) => {
    const request = getRequest()
    const result = await api.removeLicense(licenseId, request)
    if (!result.ok) throw new Error(result.error)
    return { ok: true }
  })

export const setPassword = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { password, passwordConfirmation, currentPassword } = input as {
      password: string
      passwordConfirmation: string
      currentPassword?: string
    }
    if (!password || password.length < 8) throw new Error('password must be at least 8 characters')
    if (password !== passwordConfirmation) throw new Error('passwords do not match')
    return { password, passwordConfirmation, currentPassword }
  })
  .handler(async ({ data }) => {
    const request = getRequest()
    const result = await api.setPassword(data.password, data.passwordConfirmation, data.currentPassword, request)
    if (!result.ok) throw new Error(result.error)
    return { ok: true }
  })

export const resendVerification = createServerFn({ method: 'POST' }).handler(async () => {
  const request = getRequest()
  const result = await api.resendVerificationEmail(request)
  if (!result.ok) throw new Error(result.error)
  return { ok: true }
})

// Re-verify a license post-checkout or on-demand. Accepts either a licenseId
// (known license) or sessionId (Stripe checkout session → resolves the license).
export const reVerifyLicense = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { licenseId, sessionId } = input as { licenseId?: string; sessionId?: string }
    if (!licenseId && !sessionId) throw new Error('licenseId or sessionId required')
    return { licenseId, sessionId }
  })
  .handler(async ({ data }) => {
    const request = getRequest()
    return api.reVerifyLicense(data, request)
  })
