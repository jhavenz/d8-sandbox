import { createFileRoute } from '@tanstack/react-router'
import CopyButton from '#/components/CopyButton'
import { getSession } from '#/lib/auth'
import { seo } from '#/lib/seo'

// /start — public Free-tier landing route (edge-cacheable, no session required)
// Split-routes architecture: Free users land here, Pro users land on /dashboard.
// Post-OAuth signup with no active subscription redirects here with ?signed_in=1
// so the banner knows to show the "signed in — upgrade to Pro" state.

export const Route = createFileRoute('/start')({
  head: () =>
    seo({
      title: 'Download Daemon8 — Free',
      description:
        'Install Daemon8 for free. No account required. Works on macOS and Linux.',
      path: '/start',
    }),
  validateSearch: (search: Record<string, unknown>) => ({
    // Set by the OAuth redirect when a new user signs up with no Pro subscription.
    signed_in: search.signed_in === '1' || search.signed_in === 'true',
  }),
  loader: async () => {
    // Attempt to load session — used only for the "signed in, upgrade to Pro" banner.
    // Route is intentionally public: loader never throws a redirect on missing session.
    const session = await getSession()
    return { session }
  },
  component: StartPage,
})

function StartPage() {
  const { session } = Route.useLoaderData()
  const { signed_in } = Route.useSearch()
  const showUpgradeBanner = signed_in && session != null

  return (
    <div className="da-start">
      {showUpgradeBanner && (
        <div className="da-upgrade-banner">
          <div className="da-upgrade-banner__heading">You&apos;re signed in.</div>
          <div className="da-upgrade-banner__body">
            Your account is ready. Upgrade to Pro to unlock browser and device observation.
          </div>
          <a href="/dashboard" className="da-upgrade-banner__cta">
            Upgrade to Pro — $50/year
          </a>
        </div>
      )}

      <main className="da-start-body">
        <div className="da-section__label">Free — No account required</div>
        <h1 className="da-section__heading">Install Daemon8</h1>
        <p className="da-section__subhead">
          Paste this command in your terminal. The installer detects your platform,
          downloads the binary, and runs setup.
        </p>

        <InstallBlock />

        <p className="da-start-postnote">
          Once installed, run <code>daemon8 setup</code> to write MCP configs
          for Claude Code, Cursor, and Windsurf.
        </p>

        <div className="da-start-upgrade">
          <p className="da-hex-card__body">
            Want browser CDP and device observation?{' '}
            <a href="/login" className="da-link">
              Upgrade to Pro — $50/device/year
            </a>
          </p>
        </div>
      </main>
    </div>
  )
}

function InstallBlock() {
  return (
    <div className="da-lic-install">
      <div className="da-lic-install__label">macOS and Linux — Apple Silicon, Intel, x86_64, ARM64</div>
      <div className="da-lic-install__row">
        <code className="da-lic-install__cmd">
          curl -fsSL https://daemon8.ai/install | sh
        </code>
        <CopyButton text="curl -fsSL https://daemon8.ai/install | sh" className="da-lic-install__copy" />
      </div>
      <div className="da-lic-install__note">No license key needed. Free forever.</div>
    </div>
  )
}

// CopyButton extracted to src/components/CopyButton.tsx (imported above).
