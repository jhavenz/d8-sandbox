import { createServerFn } from '@tanstack/react-start'
import { getRequest, getResponseHeaders } from '@tanstack/react-start/server'
import * as api from '#/lib/api'

export const getSession = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest()
  return api.getUser(request)
})

export const getLicenses = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest()
  return api.getUserLicenses(request)
})

export const getFreeLicenseFn = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest()
  return api.getFreeLicense(request)
})

export const getLicenseDevicesFn = createServerFn({ method: 'GET' })
  .inputValidator((input: unknown) => {
    const { licenseId } = input as { licenseId: string }
    if (!licenseId || typeof licenseId !== 'string') throw new Error('license ID required')
    return { licenseId }
  })
  .handler(async ({ data: { licenseId } }) => {
    const request = getRequest()
    return api.getLicenseDevices(licenseId, request)
  })

export const loginWithEmailFn = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { email, password } = input as { email: string; password: string }
    if (!email || typeof email !== 'string') throw new Error('email required')
    if (!password || typeof password !== 'string') throw new Error('password required')
    return { email, password }
  })
  .handler(async ({ data: { email, password } }) => {
    const request = getRequest()
    const { user, setCookie } = await api.loginWithEmail(email, password, request)
    if (setCookie) {
      getResponseHeaders().append('Set-Cookie', setCookie)
    }
    return { user }
  })

export const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  const request = getRequest()
  const setCookie = await api.destroySession(request)
  if (setCookie) {
    getResponseHeaders().append('Set-Cookie', setCookie)
  }
  return { ok: true }
})

export const registerWithEmailFn = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { email } = input as { email: string }
    if (!email || typeof email !== 'string') throw new Error('email required')
    return { email }
  })
  .handler(async ({ data: { email } }) => {
    return api.registerWithEmail(email)
  })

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

export const deactivateLicenseFn = createServerFn({ method: 'POST' })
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

export const createStripeCheckoutFn = createServerFn({ method: 'POST' }).handler(async () => {
  const request = getRequest()
  return api.createStripeCheckout(request)
})

export const createStripePortalFn = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { licenseId } = input as { licenseId: string }
    if (!licenseId || typeof licenseId !== 'string') throw new Error('license ID required')
    return { licenseId }
  })
  .handler(async ({ data: { licenseId } }) => {
    const request = getRequest()
    return api.createStripePortal(licenseId, request)
  })

export const verifyEmailFn = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { verifyPath } = input as { verifyPath: string }
    if (!verifyPath || typeof verifyPath !== 'string') throw new Error('verifyPath required')
    return { verifyPath }
  })
  .handler(async ({ data: { verifyPath } }) => {
    return api.verifyEmailByPath(verifyPath)
  })

export const resendVerificationFn = createServerFn({ method: 'POST' }).handler(async () => {
  const request = getRequest()
  return api.resendVerificationEmail(request)
})
