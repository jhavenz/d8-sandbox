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

export const setPasswordFn = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { password, passwordConfirmation, currentPassword } = input as {
      password: string
      passwordConfirmation: string
      currentPassword?: string
    }
    if (!password || typeof password !== 'string') throw new Error('Password required.')
    if (!passwordConfirmation || typeof passwordConfirmation !== 'string') throw new Error('Please confirm your password.')
    if (password.length < 8) throw new Error('Password must be at least 8 characters.')
    if (password !== passwordConfirmation) throw new Error('Passwords do not match.')
    return { password, passwordConfirmation, currentPassword }
  })
  .handler(async ({ data: { password, passwordConfirmation, currentPassword } }) => {
    const request = getRequest()
    return api.setPassword(password, passwordConfirmation, currentPassword, request)
  })
