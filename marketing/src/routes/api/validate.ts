import { createFileRoute } from '@tanstack/react-router'
import { signToken } from '#/lib/license'
import { supabase } from '#/lib/supabase'

const MAX_KEY_LENGTH = 30
const MAX_MACHINE_LENGTH = 128

function json(data: Record<string, unknown>, status: number, extra?: HeadersInit) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...extra },
  })
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export const Route = createFileRoute('/api/validate')({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),

      POST: async ({ request }) => {
        let body: { key?: string; machine?: string }
        try {
          body = await request.json()
        } catch {
          return json({ error: 'invalid request body' }, 400, CORS_HEADERS)
        }

        const { key, machine } = body
        if (
          !key || !machine ||
          typeof key !== 'string' || typeof machine !== 'string' ||
          key.length > MAX_KEY_LENGTH || machine.length > MAX_MACHINE_LENGTH ||
          !key.startsWith('k_')
        ) {
          return json({ error: 'invalid request' }, 400, CORS_HEADERS)
        }

        const { data: license, error } = await supabase
          .from('daemon8_licenses')
          .select('*')
          .eq('id', key)
          .single()

        if (error || !license) {
          return json({ error: 'invalid license key' }, 401, CORS_HEADERS)
        }

        const today = new Date().toISOString().split('T')[0]
        if (license.expires_at < today && !license.stripe_subscription_id) {
          return json({ error: 'subscription expired' }, 402, CORS_HEADERS)
        }

        if (license.machine_id === null) {
          const { error: updateError } = await supabase
            .from('daemon8_licenses')
            .update({
              machine_id: machine,
              activated_at: new Date().toISOString(),
            })
            .eq('id', key)

          if (updateError) {
            return json({ error: 'internal error' }, 500, CORS_HEADERS)
          }
        } else if (license.machine_id !== machine) {
          return json({ error: 'license bound to another machine' }, 403, CORS_HEADERS)
        }

        const now = new Date()
        const validUntil = new Date(now.getTime() + 48 * 60 * 60 * 1000)

        const token = signToken({
          key,
          email: license.email,
          expires: license.expires_at,
          machine,
          valid_until: validUntil.toISOString(),
          server_time: now.toISOString(),
        })

        return new Response(token, {
          status: 200,
          headers: { 'Content-Type': 'text/plain', ...CORS_HEADERS },
        })
      },
    },
  },
})
