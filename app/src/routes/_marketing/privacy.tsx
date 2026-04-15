import { createFileRoute } from '@tanstack/react-router'
import { seo } from '#/lib/seo'
import { Footer } from '#/components/Footer'

export const Route = createFileRoute('/_marketing/privacy')({
  head: () => {
    const s = seo({ title: 'Privacy Policy', description: 'Privacy Policy for Daemon8.', path: '/privacy' })
    return { title: s.title, meta: s.meta, links: s.links }
  },
  component: PrivacyPage,
})

function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">
        <div className="max-w-[720px] mx-auto px-4 py-16">
          <p className="text-[13px] text-d8-primary tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>LEGAL</p>
          <h1 className="text-[32px] text-d8-text tracking-[-0.02em] mb-2">Privacy Policy</h1>
          <p className="text-[13px] text-d8-text-muted mb-12">Last updated: April 14, 2026</p>

          <div className="space-y-10 text-[15px] leading-relaxed text-d8-text-muted">

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Overview</h2>
              <p>
                Daemon8 is operated by Havy.tech LLC ("we", "us", "our"). This policy describes what
                data we collect when you use daemon8.ai and the Daemon8 software, how we use it, and
                your rights regarding it. We collect the minimum necessary to provide the service.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Data we collect</h2>
              <div className="space-y-4">
                <div>
                  <p className="text-d8-text text-[14px] mb-1" style={{ fontWeight: 500 }}>Account data</p>
                  <p>
                    Email address, name, and avatar URL (when signing in via Google or GitHub OAuth).
                    We store a hashed password only if you set one. We do not store OAuth provider
                    tokens after the sign-in flow completes.
                  </p>
                </div>
                <div>
                  <p className="text-d8-text text-[14px] mb-1" style={{ fontWeight: 500 }}>Payment data</p>
                  <p>
                    Billing is handled by Stripe. We store your Stripe customer ID to link your
                    account to a subscription. We never see or store raw card numbers, expiry dates,
                    or CVV codes — those go directly to Stripe's servers.
                  </p>
                </div>
                <div>
                  <p className="text-d8-text text-[14px] mb-1" style={{ fontWeight: 500 }}>Daemon telemetry</p>
                  <p>
                    When the Daemon8 binary is installed and running, it sends periodic pings to our
                    API containing: machine ID (a random UUID generated at install, not linked to hardware
                    serial numbers), operating system and version, daemon version, uptime, and aggregate
                    usage counts (number of tool calls and active browser sessions in the last period).
                    This data is used to understand how the software is used and to show you your
                    connected devices in the dashboard. You can opt out by not installing the daemon
                    or by stopping the daemon service.
                  </p>
                </div>
                <div>
                  <p className="text-d8-text text-[14px] mb-1" style={{ fontWeight: 500 }}>Server logs</p>
                  <p>
                    Our servers log standard HTTP request metadata (IP address, timestamp, URL, response
                    code) for security and debugging. These logs are retained for 30 days and are not
                    used for advertising.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>How we use your data</h2>
              <ul className="space-y-2 list-disc list-inside">
                <li>Authenticate your account and keep your session active</li>
                <li>Issue and validate license tokens for the daemon binary</li>
                <li>Process subscription payments and send billing receipts</li>
                <li>Send transactional emails (email verification, account notices)</li>
                <li>Display connected devices in your dashboard</li>
                <li>Diagnose bugs and improve the software</li>
              </ul>
              <p className="mt-4">
                We do not sell your data. We do not use your data for advertising. We do not share
                your data with third parties except as described in the section below.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Third-party processors</h2>
              <div className="space-y-3">
                <div className="flex gap-4">
                  <span className="text-d8-text text-[14px] shrink-0 w-24" style={{ fontWeight: 500 }}>Stripe</span>
                  <span>Payment processing and subscription management. Stripe's privacy policy governs data you provide during checkout.</span>
                </div>
                <div className="flex gap-4">
                  <span className="text-d8-text text-[14px] shrink-0 w-24" style={{ fontWeight: 500 }}>Resend</span>
                  <span>Transactional email delivery (verification links, account notices).</span>
                </div>
                <div className="flex gap-4">
                  <span className="text-d8-text text-[14px] shrink-0 w-24" style={{ fontWeight: 500 }}>Google / GitHub</span>
                  <span>OAuth sign-in only. We receive your public profile information (email, name, avatar) to create or link your account. We do not request access to your repositories, calendar, or any other data.</span>
                </div>
                <div className="flex gap-4">
                  <span className="text-d8-text text-[14px] shrink-0 w-24" style={{ fontWeight: 500 }}>DigitalOcean</span>
                  <span>Infrastructure hosting (servers and managed Postgres database) in the US-East region.</span>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Data retention</h2>
              <p>
                Account data is retained for the life of your account. If you delete your account,
                your personal data is removed within 30 days, except where retention is required by
                law (e.g., billing records). Aggregate usage statistics may be retained in anonymized
                form. Server logs are retained for 30 days.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Your rights</h2>
              <p>
                You may request a copy of the data we hold about you, ask us to correct inaccurate
                data, or request deletion of your account and associated data. Email us at{' '}
                <a href="mailto:mail@havy.tech" className="text-d8-primary hover:opacity-80 transition-opacity">mail@havy.tech</a>{' '}
                to make any of these requests. We will respond within 30 days.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Cookies and sessions</h2>
              <p>
                We use a single session cookie to keep you signed in. We do not use tracking cookies,
                advertising cookies, or third-party analytics cookies. No fingerprinting.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Changes to this policy</h2>
              <p>
                If we make material changes to this policy, we will notify you by email at the address
                on your account before the changes take effect. Continued use of Daemon8 after
                notification constitutes acceptance of the updated policy.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Contact</h2>
              <p>
                Havy.tech LLC<br />
                <a href="mailto:mail@havy.tech" className="text-d8-primary hover:opacity-80 transition-opacity">mail@havy.tech</a>
              </p>
            </section>

          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
