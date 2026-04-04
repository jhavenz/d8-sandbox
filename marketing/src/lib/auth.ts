import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import * as api from '#/lib/api'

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
