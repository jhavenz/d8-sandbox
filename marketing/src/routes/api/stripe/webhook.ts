import { createFileRoute } from '@tanstack/react-router'
import Stripe from 'stripe'
import { generateLicenseKey, expiresOneYearFromNow, expiresInDays } from '#/lib/license'
import { supabase } from '#/lib/supabase'

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!)
}

async function sendLicenseEmail(email: string, licenseKey: string, isTrial: boolean) {
  const { Resend } = await import('resend')
  const resend = new Resend(process.env.RESEND_API_KEY)

  const installBlock = [
    'Install (macOS/Linux):',
    `  curl -fsSL https://daemon8.ai/install/${licenseKey} | sh`,
    '',
    'Install (Windows PowerShell):',
    `  irm https://daemon8.ai/install/${licenseKey}.ps1 | iex`,
    '',
    'Manual setup:',
    '  1. Download from https://daemon8.ai/releases/latest',
    `  2. Set environment variable: DAEMON8_LICENSE_KEY=${licenseKey}`,
    '  3. Run: daemon8 serve',
  ]

  const subject = isTrial ? 'Your Daemon8 Trial' : 'Your Daemon8 License'
  const intro = isTrial
    ? [`Your 7-day free trial is active.`, '', `Your license key: ${licenseKey}`]
    : [`Your license key: ${licenseKey}`]

  await resend.emails.send({
    from: 'Daemon8 <hello@daemon8.ai>',
    to: email,
    subject,
    text: [...intro, '', ...installBlock].join('\n'),
  })
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const email = session.customer_email ?? session.customer_details?.email
  if (!email) throw new Error('checkout session missing customer email')

  const isTrial = session.payment_status === 'no_payment_required'
  const licenseKey = generateLicenseKey()
  const expiresAt = isTrial ? expiresInDays(7) : expiresOneYearFromNow()

  const { error } = await supabase.from('daemon8_licenses').insert({
    id: licenseKey,
    email,
    stripe_customer_id: typeof session.customer === 'string' ? session.customer : session.customer?.id,
    stripe_subscription_id: typeof session.subscription === 'string' ? session.subscription : session.subscription?.id,
    created_at: new Date().toISOString(),
    expires_at: expiresAt,
  })

  if (error) throw new Error(`license insert failed: ${error.message}`)

  await sendLicenseEmail(email, licenseKey, isTrial)
}

async function handleInvoicePaid(invoice: Stripe.Invoice) {
  const subscriptionId =
    typeof invoice.subscription === 'string'
      ? invoice.subscription
      : invoice.subscription?.id

  if (!subscriptionId) return

  const { error } = await supabase
    .from('daemon8_licenses')
    .update({ expires_at: expiresOneYearFromNow() })
    .eq('stripe_subscription_id', subscriptionId)

  if (error) throw new Error(`license expiry update failed: ${error.message}`)
}

async function handleTrialWillEnd(subscription: Stripe.Subscription) {
  const { data: license } = await supabase
    .from('daemon8_licenses')
    .select('email')
    .eq('stripe_subscription_id', subscription.id)
    .single()

  if (!license) return

  const { Resend } = await import('resend')
  const resend = new Resend(process.env.RESEND_API_KEY)

  await resend.emails.send({
    from: 'Daemon8 <hello@daemon8.ai>',
    to: license.email,
    subject: 'Your Daemon8 trial ends in 3 days',
    text: [
      'Your 7-day Daemon8 trial ends in 3 days.',
      '',
      'Your card on file will be charged $49/year to continue.',
      'No action needed if you want to keep using Daemon8.',
      '',
      'To cancel, visit your Stripe billing portal or reply to this email.',
    ].join('\n'),
  })
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const { data: license } = await supabase
    .from('daemon8_licenses')
    .select('id, email, expires_at')
    .eq('stripe_subscription_id', subscription.id)
    .single()

  if (!license) return

  const { Resend } = await import('resend')
  const resend = new Resend(process.env.RESEND_API_KEY)

  await resend.emails.send({
    from: 'Daemon8 <hello@daemon8.ai>',
    to: license.email,
    subject: 'Daemon8 subscription cancelled',
    text: `Your Daemon8 license will remain active until ${license.expires_at}. After that date, the daemon will stop running.`,
  })
}

export const Route = createFileRoute('/api/stripe/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const stripe = getStripe()
        const body = await request.text()
        const sig = request.headers.get('stripe-signature')

        if (!sig) {
          return new Response(
            JSON.stringify({ error: 'missing signature' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } },
          )
        }

        let event: Stripe.Event
        try {
          event = stripe.webhooks.constructEvent(
            body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET!,
          )
        } catch {
          return new Response(
            JSON.stringify({ error: 'invalid signature' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } },
          )
        }

        try {
          switch (event.type) {
            case 'checkout.session.completed':
              await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session)
              break
            case 'invoice.paid':
              await handleInvoicePaid(event.data.object as Stripe.Invoice)
              break
            case 'customer.subscription.trial_will_end':
              await handleTrialWillEnd(event.data.object as Stripe.Subscription)
              break
            case 'customer.subscription.deleted':
              await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
              break
          }
        } catch (err) {
          console.error(`Webhook handler failed for ${event.type}:`, err)
          return new Response(
            JSON.stringify({ error: 'handler failed' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } },
          )
        }

        return new Response(
          JSON.stringify({ received: true }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      },
    },
  },
})
