import { createFileRoute } from '@tanstack/react-router'
import Stripe from 'stripe'

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!)
}

export const Route = createFileRoute('/api/stripe/checkout')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const stripe = getStripe()

        const origin = request.headers.get('origin') ?? 'https://daemon8.ai'

        const session = await stripe.checkout.sessions.create({
          mode: 'subscription',
          subscription_data: { trial_period_days: 7 },
          line_items: [
            {
              price: process.env.STRIPE_PRICE_ID!,
              quantity: 1,
            },
          ],
          success_url: `${origin}?checkout=success`,
          cancel_url: `${origin}?checkout=cancelled`,
        })

        if (!session.url) {
          return new Response('failed to create checkout session', { status: 500 })
        }

        return Response.redirect(session.url, 303)
      },
    },
  },
})
