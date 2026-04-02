import { createFileRoute } from '@tanstack/react-router'
import Stripe from 'stripe'

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!)
}

const ALLOWED_ORIGINS = [
  'https://daemon8.ai',
  'http://localhost:3000',
  'http://localhost:3004',
]

export const Route = createFileRoute('/api/stripe/checkout')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const origin = request.headers.get('origin')
        if (!origin || !ALLOWED_ORIGINS.includes(origin)) {
          return new Response(
            JSON.stringify({ error: 'invalid origin' }),
            { status: 403, headers: { 'Content-Type': 'application/json' } },
          )
        }

        const stripe = getStripe()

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
          return new Response(
            JSON.stringify({ error: 'failed to create checkout session' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } },
          )
        }

        return Response.redirect(session.url, 303)
      },
    },
  },
})
