import { createFileRoute } from '@tanstack/react-router'
import { Daemon8Icon } from '#/components/Daemon8Logo'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/terms')({
  head: () => seo({
    title: 'Terms of Service -- Daemon8',
    description: 'Terms of service for Daemon8 by Havy.tech LLC.',
    path: '/terms',
  }),
  component: TermsPage,
})

function TermsPage() {
  return (
    <div className="da-legal">
      <header className="da-legal__header">
        <a href="/" className="da-auth-logo">
          <Daemon8Icon size={28} />
          <span className="da-auth-logo__wordmark">DAEMON<span>8</span></span>
        </a>
      </header>

      <main className="da-legal__body">
        <h1>Terms of Service</h1>
        <p className="da-legal__updated">Last updated: April 4, 2026</p>

        <p>
          These terms govern your use of Daemon8, a product
          of <a href="https://havy.tech">Havy.tech LLC</a> ("we", "us", "our").
          By using Daemon8, you agree to these terms.
        </p>

        <h2>License</h2>
        <p>
          Daemon8 is commercial software. A valid license key is required to run the daemon
          beyond the 7-day free trial. Each license key is bound to a single machine. You may
          transfer a license to a different machine by deactivating it from your dashboard first.
        </p>

        <h3>License Scope</h3>
        <ul>
          <li>Each license permits use on one (1) device at a time</li>
          <li>Licenses are non-transferable to other users</li>
          <li>You may purchase multiple licenses for multiple devices</li>
          <li>The daemon binary may not be redistributed, reverse-engineered, or modified</li>
        </ul>

        <h2>Free Trial</h2>
        <p>
          New accounts receive a 7-day free trial with full functionality. No payment information
          is required to start a trial. After the trial expires, the daemon stops running until
          you upgrade to a paid subscription.
        </p>

        <h2>Subscriptions and Billing</h2>
        <ul>
          <li>Paid licenses are billed annually at the current price ($49.99/year per device)</li>
          <li>Subscriptions renew automatically unless cancelled</li>
          <li>You may cancel at any time from the dashboard -- your license remains active until the end of the billing period</li>
          <li>Refunds are handled on a case-by-case basis -- contact us within 14 days of purchase</li>
          <li>Prices may change with 30 days notice; existing subscriptions are honored at their current rate until renewal</li>
        </ul>

        <h2>Your Data</h2>
        <p>
          The Daemon8 binary runs locally on your machine. Runtime observations (logs, network
          activity, console output) are stored locally and never transmitted to our servers.
          See our <a href="/privacy">Privacy Policy</a> for details on what data we do collect.
        </p>

        <h2>Availability</h2>
        <p>
          We aim for high availability of the license validation server and download infrastructure.
          The daemon operates offline after initial activation -- temporary server downtime does not
          affect running instances. We do not guarantee uptime and are not liable for interruptions.
        </p>

        <h2>Restrictions</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Share, resell, or sublicense your license key</li>
          <li>Circumvent or disable the license validation mechanism</li>
          <li>Use the software for illegal purposes</li>
          <li>Reverse-engineer, decompile, or extract source code from the daemon binary</li>
        </ul>

        <h2>Termination</h2>
        <p>
          We reserve the right to terminate your license for violation of these terms. Upon
          termination, you must uninstall the daemon and delete all copies of the binary.
        </p>

        <h2>Limitation of Liability</h2>
        <p>
          Daemon8 is provided "as is" without warranty of any kind. Havy.tech LLC is not liable
          for any damages arising from the use of Daemon8, including but not limited to data loss,
          system downtime, or interruption of development workflows. Our total liability is limited
          to the amount you paid for your license in the 12 months preceding the claim.
        </p>

        <h2>Changes to Terms</h2>
        <p>
          We may update these terms. Material changes will be communicated via email to active
          subscribers. Continued use of Daemon8 after changes constitutes acceptance.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about these terms? Reach us
          at <a href="https://havy.tech/contact">havy.tech/contact</a> or
          email <a href="mailto:legal@havy.tech">legal@havy.tech</a>.
        </p>

        <div className="da-legal__company">
          <a href="https://havy.tech">Havy.tech LLC</a>
        </div>
      </main>

      <footer className="da-legal__footer">
        <a href="/">&larr; daemon8.ai</a>
        <span className="da-legal__footer-sep" />
        <a href="/privacy">Privacy Policy</a>
      </footer>
    </div>
  )
}
