import { createFileRoute } from '@tanstack/react-router'
import { Daemon8Icon } from '#/components/Daemon8Logo'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/privacy')({
  head: () => seo({
    title: 'Privacy Policy -- Daemon8',
    description: 'Privacy policy for Daemon8 by Havy.tech LLC.',
    path: '/privacy',
  }),
  component: PrivacyPage,
})

function PrivacyPage() {
  return (
    <div className="da-legal">
      <header className="da-legal__header">
        <a href="/" className="da-auth-logo">
          <Daemon8Icon size={28} />
          <span className="da-auth-logo__wordmark">DAEMON<span>8</span></span>
        </a>
      </header>

      <main className="da-legal__body">
        <h1>Privacy Policy</h1>
        <p className="da-legal__updated">Last updated: April 4, 2026</p>

        <p>
          Daemon8 is a product of <a href="https://havy.tech">Havy.tech LLC</a> ("we", "us", "our").
          This policy describes how we collect, use, and protect your information when you use
          the Daemon8 software and daemon8.ai website.
        </p>

        <h2>Information We Collect</h2>

        <h3>Account Information</h3>
        <p>
          When you sign in via Google or GitHub, we receive your email address, display name,
          and profile photo from the OAuth provider. We store this to identify your account.
        </p>

        <h3>License and Billing</h3>
        <p>
          We store your license keys, machine identifiers (a one-way hash of your hardware ID),
          and Stripe customer/subscription IDs. We do not store credit card numbers -- all payment
          processing is handled by <a href="https://stripe.com/privacy">Stripe</a>.
        </p>

        <h3>Runtime Observations</h3>
        <p>
          The Daemon8 binary collects runtime observations (logs, network requests, console output)
          from your local applications and browsers. This data is stored locally on your machine
          in a SQLite database with a configurable retention period (default: 1 hour). <strong>This
          data never leaves your machine.</strong> It is not transmitted to our servers or any
          third party.
        </p>

        <h3>License Validation</h3>
        <p>
          The daemon contacts our server periodically to validate your license key. These requests
          include your license key and a hashed machine identifier. No application data, source
          code, or runtime observations are transmitted during validation.
        </p>

        <h2>How We Use Your Information</h2>
        <ul>
          <li>To authenticate your account and manage your license</li>
          <li>To process payments via Stripe</li>
          <li>To send transactional emails (purchase confirmations, cancellation notices)</li>
          <li>To validate your license when the daemon starts</li>
        </ul>

        <h2>What We Do Not Do</h2>
        <ul>
          <li>We do not sell your personal information</li>
          <li>We do not collect or transmit your application data, source code, or runtime observations</li>
          <li>We do not send marketing emails (we only email you about your purchase)</li>
          <li>We do not use tracking pixels or third-party analytics on daemon8.ai</li>
        </ul>

        <h2>Data Retention</h2>
        <p>
          Account data is retained for the lifetime of your account. If you cancel your subscription,
          your account and license data remain until your license expires. You may request deletion
          of your account by contacting us.
        </p>

        <h2>Third-Party Services</h2>
        <ul>
          <li><strong>Stripe</strong> -- payment processing (<a href="https://stripe.com/privacy">privacy policy</a>)</li>
          <li><strong>Resend</strong> -- transactional email delivery (<a href="https://resend.com/legal/privacy-policy">privacy policy</a>)</li>
          <li><strong>Cloudflare</strong> -- DNS and CDN (<a href="https://www.cloudflare.com/privacypolicy/">privacy policy</a>)</li>
          <li><strong>DigitalOcean</strong> -- infrastructure hosting (<a href="https://www.digitalocean.com/legal/privacy-policy">privacy policy</a>)</li>
        </ul>

        <h2>Contact</h2>
        <p>
          For privacy questions or data deletion requests, contact us
          at <a href="https://havy.tech/contact">havy.tech/contact</a> or
          email <a href="mailto:privacy@havy.tech">privacy@havy.tech</a>.
        </p>

        <div className="da-legal__company">
          <a href="https://havy.tech">Havy.tech LLC</a>
        </div>
      </main>

      <footer className="da-legal__footer">
        <a href="/">&larr; daemon8.ai</a>
        <span className="da-legal__footer-sep" />
        <a href="/terms">Terms of Service</a>
      </footer>
    </div>
  )
}
