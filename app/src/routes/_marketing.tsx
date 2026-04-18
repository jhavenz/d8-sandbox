import { createFileRoute, Outlet, Link, useRouterState } from '@tanstack/react-router'
import { getSession } from '#/lib/server'
import { StickyHeader } from '#/components/StickyHeader'

export const Route = createFileRoute('/_marketing')({
  loader: async () => {
    const user = await getSession()
    return { user: user ?? null }
  },
  component: MarketingLayout,
})

function InPageNav({ loggedIn }: { loggedIn: boolean }) {
  return (
    <header className="hidden md:block w-full px-4 border-b border-d8-border/40">
      <div className="mx-auto max-w-[960px] h-16 flex items-center justify-between">
        <nav className="hidden md:flex items-center gap-6">
          <a href="#pricing" className="text-[14px] text-d8-text-muted hover:text-d8-text tracking-[0.02em] transition-colors duration-200">Pricing</a>
          <Link to="/docs" className="text-[14px] text-d8-text-muted hover:text-d8-text tracking-[0.02em] transition-colors duration-200">Docs</Link>
          <a href="#contact" className="text-[14px] text-d8-text-muted hover:text-d8-text tracking-[0.02em] transition-colors duration-200">Contact</a>
        </nav>
        <div className="hidden md:flex items-center gap-3">
          {loggedIn ? (
            <Link to="/dashboard" className="px-4 py-2 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="px-4 py-2 border border-d8-border-bright text-d8-text rounded-[4px] text-[14px] tracking-[0.02em] hover:bg-d8-surface-1 transition-colors duration-200">
                Sign In
              </Link>
              <Link to="/start" className="px-4 py-2 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function MarketingLayout() {
  const { user } = Route.useLoaderData()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const isHomepage = pathname === '/'

  return (
    <>
      {!isHomepage && <InPageNav loggedIn={!!user} />}
      <StickyHeader loggedIn={!!user} />
      <Outlet />
    </>
  )
}
