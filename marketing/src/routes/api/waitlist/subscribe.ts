import { createFileRoute } from '@tanstack/react-router'
import { supabase } from '#/lib/supabase'

const MAX_EMAIL_LENGTH = 254

function json(data: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export const Route = createFileRoute('/api/waitlist/subscribe')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { email?: string }
        try {
          body = await request.json()
        } catch {
          return json({ error: 'invalid request body' }, 400)
        }

        const { email } = body
        if (
          !email || typeof email !== 'string' ||
          email.length > MAX_EMAIL_LENGTH ||
          !email.includes('@') || !email.includes('.')
        ) {
          return json({ error: 'valid email required' }, 400)
        }

        const normalized = email.toLowerCase().trim()

        // Check if already confirmed -- silently succeed to avoid enumeration.
        const { data: existing } = await supabase
          .from('daemon8_waitlist')
          .select('confirmed')
          .eq('email', normalized)
          .maybeSingle()

        if (existing?.confirmed) {
          return json({ ok: true }, 200)
        }

        const token = crypto.randomUUID()
        const ua = request.headers.get('user-agent') ?? ''
        const platform = /Windows/.test(ua) ? 'windows' : /Linux/.test(ua) ? 'linux' : 'other'

        if (existing) {
          // Unconfirmed -- refresh token so the new link works.
          await supabase
            .from('daemon8_waitlist')
            .update({ token })
            .eq('email', normalized)
        } else {
          const { error } = await supabase
            .from('daemon8_waitlist')
            .insert({ email: normalized, platform, token, confirmed: false })

          if (error) return json({ error: 'internal error' }, 500)
        }

        const host = request.headers.get('host') ?? 'daemon8.ai'
        const proto = host.startsWith('localhost') ? 'http' : 'https'
        const confirmUrl = `${proto}://${host}/api/waitlist/confirm?token=${token}`

        const { Resend } = await import('resend')
        const resend = new Resend(process.env.RESEND_API_KEY)

        await resend.emails.send({
          from: 'Daemon8 <hello@daemon8.ai>',
          to: normalized,
          subject: 'Confirm your spot on the Daemon8 waitlist',
          text: [
            'Thanks for your interest in Daemon8.',
            '',
            'Click the link below to confirm your email:',
            confirmUrl,
            '',
            "You'll be among the first to know when Daemon8 comes to more platforms.",
            '',
            '-- The Daemon8 Team',
          ].join('\n'),
        })

        return json({ ok: true }, 200)
      },
    },
  },
})
