import { createFileRoute } from '@tanstack/react-router'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/referral-terms')({
  head: () => seo({
    title: 'Referral Program Terms -- Daemon8',
    description: 'Terms and conditions for the Daemon8 referral program.',
    path: '/referral-terms',
  }),
  component: ReferralTermsPage,
})

function ReferralTermsPage() {
  return (
    <div className="da-content-page">
      <div className="da-content-page__inner">
        <div className="da-section__label" style={{ marginBottom: '0.5rem' }}>Legal</div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--da-text)' }}>
          Referral Program Terms
        </h1>
        <p style={{ color: 'var(--da-muted)', fontSize: '0.875rem', marginBottom: '2rem' }}>
          Last updated: April 2026
        </p>

        <Section title="Program Overview">
          <p>
            The Daemon8 referral program lets existing subscribers share a personal referral link.
            When someone signs up and subscribes using your link, both you and the new subscriber
            receive a $10 account credit. Current reward amounts: $10 off the new subscriber's
            first year; $10 credit applied to the referrer's account.
          </p>
        </Section>

        <Section title="Eligibility">
          <ul>
            <li>You must have a verified Daemon8 account to participate as a referrer.</li>
            <li>The referred person must be a new Daemon8 subscriber with no prior paid subscription.</li>
            <li>You may not refer yourself. Accounts sharing the same identity, payment method, or device will be disqualified.</li>
            <li>Referrals are only valid when made through your personal referral link (<code>daemon8.ai/join/YOUR_CODE</code>) or query parameter (<code>?ref=YOUR_CODE</code>).</li>
          </ul>
        </Section>

        <Section title="Referee Discount">
          <p>
            The $10 discount is applied automatically at checkout to the referred subscriber's first
            annual invoice. It applies to one subscription only and does not carry over to renewals
            or additional licenses purchased in the same transaction beyond the subscription discount.
          </p>
        </Section>

        <Section title="Referrer Credit">
          <ul>
            <li>Credits are held for 14 days after the referred subscriber's first payment to allow time for refund review.</li>
            <li>After the hold period, the $10 credit is applied to your Stripe customer balance and automatically deducted from your next invoice.</li>
            <li>Credits have no cash value and are non-transferable.</li>
            <li>If you do not have an active paid subscription within 90 days of the referred subscriber's first payment, the credit lapses and will not be applied.</li>
            <li>Credits are issued in USD only.</li>
          </ul>
        </Section>

        <Section title="Fraud and Abuse">
          <p>
            Havy.tech LLC reserves the right to disqualify referrals and terminate accounts involved in
            fraudulent activity, including but not limited to: self-referrals, use of multiple accounts,
            coupon manipulation, or coordinated abuse of the referral system. Disqualified credits will
            be reversed.
          </p>
        </Section>

        <Section title="Program Changes">
          <p>
            Havy.tech LLC may modify, suspend, or terminate the referral program at any time without
            prior notice. Reward amounts and terms are subject to change. Pending credits at the time
            of termination will be honored at Havy.tech LLC's discretion.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Questions about the referral program can be directed to{' '}
            <a href="mailto:hello@daemon8.ai" style={{ color: 'var(--da-text)' }}>hello@daemon8.ai</a>.
          </p>
        </Section>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--da-text)' }}>
        {title}
      </h2>
      <div style={{ fontSize: '0.9rem', color: 'var(--da-muted)', lineHeight: 1.65 }}>
        {children}
      </div>
    </section>
  )
}
