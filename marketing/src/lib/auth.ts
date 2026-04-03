import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr'

function getSupabaseServerClient() {
  const request = getRequest()
  const headers = new Headers()

  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          const cookie = request.headers.get('cookie') ?? ''
          return parseCookieHeader(cookie)
        },
        setAll(cookies) {
          for (const { name, value, options } of cookies) {
            headers.append('Set-Cookie', serializeCookieHeader(name, value, options))
          }
        },
      },
    },
  )
}

export const getSession = createServerFn({ method: 'GET' }).handler(async () => {
  const supabase = getSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user ? { email: user.email!, id: user.id } : null
})

export const getLicenses = createServerFn({ method: 'GET' }).handler(async () => {
  const supabase = getSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user?.email) return []

  const { data } = await supabase
    .from('daemon8_licenses')
    .select('id, email, machine_id, created_at, expires_at, activated_at, stripe_subscription_id')
    .eq('email', user.email)
    .order('created_at', { ascending: false })

  return data ?? []
})

export const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  const supabase = getSupabaseServerClient()
  await supabase.auth.signOut()
  return { ok: true }
})

export const sendMagicLink = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const { email } = input as { email: string }
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      throw new Error('valid email required')
    }
    return { email }
  })
  .handler(async ({ data: { email } }) => {
    const supabase = getSupabaseServerClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${process.env.VITE_SUPABASE_URL ? 'http://localhost:3004' : 'https://daemon8.ai'}/dashboard` },
    })
    if (error) throw new Error(error.message)
    return { sent: true }
  })
