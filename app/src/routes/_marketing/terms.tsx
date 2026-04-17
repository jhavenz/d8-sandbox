import { createFileRoute } from '@tanstack/react-router'
import { seo } from '#/lib/seo'
import { Footer } from '#/components/Footer'

export const Route = createFileRoute('/_marketing/terms')({
  head: () => {
    const s = seo({ title: 'Terms of Service', description: 'Terms of Service for Daemon8.', path: '/terms' })
    return { title: s.title, meta: s.meta, links: s.links }
  },
  component: TermsPage,
})

function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">
        <div className="max-w-[720px] mx-auto px-4 py-16">
          <p className="text-[13px] text-d8-primary tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>LEGAL</p>
          <h1 className="text-[32px] text-d8-text tracking-[-0.02em] mb-2">Terms of Service</h1>
          <p className="text-[13px] text-d8-text-muted mb-12">Last updated: April 14, 2026</p>

          <div className="space-y-10 text-[15px] leading-relaxed text-d8-text-muted">

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Agreement</h2>
              <p>
                These Terms of Service ("Terms") govern your use of Daemon8 and daemon8.ai
                (the "Service"), operated by Havy.tech LLC ("we", "us", "our"). By creating an
                account or using the Service, you agree to these Terms. If you are using the Service
                on behalf of an organization, you represent that you have authority to bind that
                organization to these Terms.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>The Service</h2>
              <p>
                Daemon8 is a runtime observation layer for AI coding agents. It provides a local
                daemon binary, an MCP server interface, and a web dashboard. The Service includes
                both a free tier (observation only) and a paid Pro tier ($100/year, unlimited devices,
                full command surface).
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Acceptable use</h2>
              <p className="mb-3">You may use the Service for lawful purposes. You may not:</p>
              <ul className="space-y-2 list-disc list-inside">
                <li>Attempt to reverse engineer, decompile, or extract source code from the daemon binary</li>
                <li>Share your license key or install token with others</li>
                <li>Use the Service to facilitate illegal activity</li>
                <li>Interfere with or disrupt the infrastructure or API</li>
                <li>Attempt to bypass rate limits or access controls</li>
              </ul>
              <p className="mt-3">
                We reserve the right to suspend, revoke, or cancel any account we believe is
                abusing the Service. We may do so without warning and without providing
                justification.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Free tier</h2>
              <p>
                The free tier is provided at no charge and allows the daemon to observe the shared
                stream. Free accounts are limited to read-only observation tools. We may modify
                or discontinue the free tier with 30 days' notice.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Paid subscription</h2>
              <div className="space-y-3">
                <p>
                  The Pro plan is $100 USD per year per account. It covers unlimited devices and the
                  full command surface. Payment is processed by Stripe.
                </p>
                <p>
                  Subscriptions auto-renew annually. You will receive an email reminder before renewal.
                  You may cancel at any time from your dashboard — your Pro access continues until the
                  end of the current billing period, after which your account reverts to the free tier.
                  No partial refunds are issued for unused time unless required by law.
                </p>
                <p>
                  We may change pricing with 30 days' notice. Existing subscriptions are not affected
                  until renewal.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>License</h2>
              <div className="space-y-3">
                <p>
                  We grant you a non-exclusive, non-transferable, revocable license to use the Daemon8
                  binary and web dashboard for your own internal development purposes. You may not
                  sublicense, resell, or redistribute the binary. All intellectual property in the
                  Service remains ours.
                </p>
                <p>
                  The daemon must continue reaching our service at regular intervals to validate its
                  license state and remain operational. If it runs too long without that validation,
                  it may stop working until contact is restored.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Disclaimer of warranties</h2>
              <p>
                THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
                INCLUDING WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR
                NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED,
                ERROR-FREE, OR FREE OF VIRUSES OR OTHER HARMFUL COMPONENTS.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Limitation of liability</h2>
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, HAVY.TECH LLC WILL NOT BE LIABLE FOR ANY
                INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF
                PROFITS OR DATA, ARISING FROM YOUR USE OF THE SERVICE, EVEN IF WE HAVE BEEN ADVISED
                OF THE POSSIBILITY OF SUCH DAMAGES. OUR TOTAL LIABILITY TO YOU FOR ALL CLAIMS ARISING
                FROM OR RELATED TO THE SERVICE WILL NOT EXCEED THE AMOUNT YOU PAID US IN THE 12 MONTHS
                PRECEDING THE CLAIM.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Governing law</h2>
              <p>
                These Terms are governed by the laws of the State of Delaware, United States, without
                regard to its conflict of law provisions. Any dispute arising from these Terms will be
                resolved in the courts of Delaware.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] text-d8-text tracking-[-0.01em] mb-3" style={{ fontWeight: 500 }}>Changes to these Terms</h2>
              <p>
                We may update these Terms from time to time. Material changes will be communicated
                by email before taking effect. Continued use of the Service after the effective date
                constitutes acceptance of the updated Terms.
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
