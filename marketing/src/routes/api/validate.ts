import { createFileRoute } from '@tanstack/react-router'
import { signToken } from '#/lib/license'
import { supabase } from '#/lib/supabase'

export const Route = createFileRoute('/api/validate')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { key?: string; machine?: string }
        try {
          body = await request.json()
        } catch {
          return new Response('invalid request', { status: 400 })
        }

        const { key, machine } = body
        if (!key || !machine || typeof key !== 'string' || typeof machine !== 'string') {
          return new Response('invalid request', { status: 400 })
        }

        const { data: license, error } = await supabase
          .from('daemon8_licenses')
          .select('*')
          .eq('id', key)
          .single()

        if (error || !license) {
          return new Response('invalid license key', { status: 401 })
        }

        const now = new Date().toISOString().split('T')[0]
        if (license.expires_at < now && !license.stripe_subscription_id) {
          return new Response('subscription expired', { status: 402 })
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
            return new Response('internal error', { status: 500 })
          }
        } else if (license.machine_id !== machine) {
          return new Response('license bound to another machine', { status: 403 })
        }

        const token = signToken({
          key,
          email: license.email,
          expires: license.expires_at,
          machine,
        })

        return new Response(token, {
          status: 200,
          headers: { 'Content-Type': 'text/plain' },
        })
      },
    },
  },
})
