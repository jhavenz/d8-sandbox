import { createFileRoute } from '@tanstack/react-router'
import { supabase } from '#/lib/supabase'

export const Route = createFileRoute('/api/waitlist/confirm')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const token = url.searchParams.get('token')

        if (!token || token.length > 36) {
          return Response.redirect(new URL('/waitlist/confirmed', request.url), 302)
        }

        const { data } = await supabase
          .from('daemon8_waitlist')
          .select('id, confirmed')
          .eq('token', token)
          .maybeSingle()

        if (data && !data.confirmed) {
          await supabase
            .from('daemon8_waitlist')
            .update({ confirmed: true, confirmed_at: new Date().toISOString() })
            .eq('token', token)
        }

        return Response.redirect(new URL('/waitlist/confirmed', request.url), 302)
      },
    },
  },
})
