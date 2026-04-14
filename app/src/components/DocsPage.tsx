import { useMemo, useState } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Menu, X } from 'lucide-react'
import { Wordmark } from './Wordmark'
import {
  DOCS_GROUPS,
  DOCS_PAGES,
  DOCS_PAGE_BY_SLUG,
  type DocsGroup,
  type DocsPage,
} from '#/content/docs'

type DocsParams = {
  slug?: string
}

const GROUP_GUIDANCE: Record<DocsGroup['id'], string> = {
  'start-here': 'Read first',
  'user-guide': 'Put it to work',
  reference: 'Look up exact details',
}

function groupPages(group: DocsGroup): DocsPage[] {
  return DOCS_PAGES.filter((page) => page.group === group.id)
}

function DocsLanding() {
  const startHerePages = groupPages(DOCS_GROUPS[0])

  return (
    <>
      <h1 className="text-[28px] md:text-[36px] text-d8-text tracking-[-0.02em] mb-3">
        Documentation for the shared-stream model
      </h1>
      <p className="text-[16px] text-d8-text-muted leading-relaxed mb-6">
        Daemon8 starts from a simple idea: application logs, browser output,
        device traces, and agent conversations should not live in separate
        worlds.
      </p>
      <p className="text-[15px] text-d8-text-muted leading-relaxed mb-8">
        Traditional tooling keeps splitting the job into pieces. These docs
        start by undoing that split. Start Here is where the mindset shift
        happens. The User Guide makes the product practical. Reference keeps
        the exact details crisp. The model should feel simple from the
        beginning too: Free or $100/year, with unlimited devices.
      </p>

      <section className="border border-d8-border rounded-[10px] bg-d8-surface-1 px-5 py-5 mb-10">
        <p className="text-[11px] uppercase tracking-[0.12em] text-d8-primary mb-2" style={{ fontWeight: 500 }}>
          Recommended Path
        </p>
        <p className="text-[15px] text-d8-text leading-relaxed mb-4">
          If this is your first time here, read the opening sequence in order,
          then use the User Guide when you want a concrete job done.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {startHerePages.map((page, index) => (
            <Link
              key={page.slug}
              to="/docs/$slug"
              params={{ slug: page.slug }}
              className="block rounded-[8px] border border-d8-border bg-d8-bg px-4 py-4 hover:border-d8-border-bright transition-colors duration-200"
            >
              <p className="text-[11px] uppercase tracking-[0.12em] text-d8-text-muted mb-1">
                Step {index + 1}
              </p>
              <p className="text-[15px] text-d8-text mb-1" style={{ fontWeight: 500 }}>
                {page.title}
              </p>
              <p className="text-[13px] text-d8-text-muted leading-relaxed">
                {page.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <div className="space-y-8">
        {DOCS_GROUPS.map((group) => {
          const pages = groupPages(group)
          return (
            <section key={group.id}>
              <div className="mb-3">
                <p
                  className="text-[12px] text-d8-text-muted tracking-[0.05em]"
                  style={{ fontWeight: 500 }}
                >
                  {group.label}
                </p>
                <p className="text-[13px] text-d8-text-muted/80 mt-1">
                  {GROUP_GUIDANCE[group.id]}
                </p>
              </div>
              <div className="space-y-3">
                {pages.map((page) => (
                  <Link
                    key={page.slug}
                    to="/docs/$slug"
                    params={{ slug: page.slug }}
                    className="block border border-d8-border rounded-[8px] bg-d8-surface-1 px-4 py-4 hover:border-d8-border-bright transition-colors duration-200"
                  >
                    <p className="text-[16px] text-d8-text mb-1" style={{ fontWeight: 500 }}>
                      {page.title}
                    </p>
                    <p className="text-[14px] text-d8-text-muted leading-relaxed">
                      {page.description}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

function DocsNotFound() {
  return (
    <div className="py-16">
      <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-3">
        Docs page not found
      </h1>
      <p className="text-[15px] text-d8-text-muted leading-relaxed">
        That docs page does not exist yet. Use the sidebar to pick one of the
        current pages.
      </p>
    </div>
  )
}

export function DocsPage() {
  const params = useParams({ strict: false }) as DocsParams
  const slug = params.slug
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const page = slug ? DOCS_PAGE_BY_SLUG[slug] : undefined
  const activeIndex = page ? DOCS_PAGES.findIndex((entry) => entry.slug === page.slug) : -1
  const prev = activeIndex > 0 ? DOCS_PAGES[activeIndex - 1] : null
  const next = activeIndex >= 0 && activeIndex < DOCS_PAGES.length - 1 ? DOCS_PAGES[activeIndex + 1] : null

  const groupedPages = useMemo(
    () =>
      DOCS_GROUPS.map((group) => ({
        group,
        pages: DOCS_PAGES.filter((entry) => entry.group === group.id),
      })),
    [],
  )

  return (
    <div className="min-h-screen">
      <header className="border-b border-d8-border h-16 flex items-center px-4 sticky top-0 bg-d8-bg/95 backdrop-blur-[4px] z-40">
        <div className="mx-auto max-w-[1040px] w-full flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen((open) => !open)}
              className="md:hidden text-d8-text-muted"
              aria-label="Toggle docs navigation"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to="/">
              <Wordmark size="sm" />
            </Link>
          </div>
          <Link
            to="/"
            className="text-[13px] text-d8-text-muted hover:text-d8-text transition-colors duration-200"
          >
            &larr; Back
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1040px] flex">
        <aside
          className={`${sidebarOpen ? 'block' : 'hidden'} md:block w-[250px] shrink-0 border-r border-d8-border p-4 sticky top-16 h-[calc(100vh-64px)] overflow-y-auto`}
        >
          <p
            className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-3"
            style={{ fontWeight: 500 }}
          >
            DOCUMENTATION
          </p>
          <nav className="space-y-5">
            <Link
              to="/docs"
              onClick={() => setSidebarOpen(false)}
              className={`block px-3 py-1.5 rounded-[4px] text-[13px] transition-colors duration-200 ${
                !slug ? 'bg-d8-surface-2 text-d8-primary' : 'text-d8-text-muted hover:text-d8-text'
              }`}
            >
              Docs Home
            </Link>
            {groupedPages.map(({ group, pages }) => (
              <div key={group.id}>
                <p
                  className="px-3 mb-2 text-[10px] uppercase text-d8-text-muted/70 tracking-[0.12em]"
                  style={{ fontWeight: 500 }}
                >
                  {group.label}
                </p>
                <p className="px-3 mb-2 text-[11px] text-d8-text-muted/70 leading-relaxed">
                  {GROUP_GUIDANCE[group.id]}
                </p>
                <div className="space-y-1 border-l border-d8-border/70 ml-3 pl-3">
                  {pages.map((entry) => (
                    <Link
                      key={entry.slug}
                      to="/docs/$slug"
                      params={{ slug: entry.slug }}
                      onClick={() => setSidebarOpen(false)}
                      className={`block px-3 py-2 rounded-[6px] text-[13px] leading-relaxed transition-colors duration-200 ${
                        slug === entry.slug
                          ? 'bg-d8-surface-2 text-d8-primary'
                          : 'text-d8-text hover:bg-d8-surface-1 hover:text-d8-primary'
                      }`}
                    >
                      {entry.navLabel}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        <main className="flex-1 min-w-0 px-4 md:px-8 py-8">
          <p className="text-[12px] text-d8-text-muted mb-6">
            <Link to="/docs" className="hover:text-d8-text transition-colors duration-200">
              Docs
            </Link>
            {page ? (
              <>
                <span className="mx-1.5">/</span>
                <span>{DOCS_GROUPS.find((group) => group.id === page.group)?.label}</span>
                <span className="mx-1.5">/</span>
                <span>{page.title}</span>
              </>
            ) : null}
          </p>

          {!slug ? (
            <DocsLanding />
          ) : page ? (
            <>
              <h1 className="text-[28px] md:text-[36px] text-d8-text tracking-[-0.02em] mb-2">
                {page.title}
              </h1>
              <p className="text-[16px] text-d8-text-muted leading-relaxed mb-8">
                {page.description}
              </p>
              <div className="space-y-4">{page.body}</div>
            </>
          ) : (
            <DocsNotFound />
          )}

          {page ? (
            <div className="grid gap-3 md:grid-cols-2 mt-12 pt-6 border-t border-d8-border">
              {prev ? (
                <Link
                  to="/docs/$slug"
                  params={{ slug: prev.slug }}
                  className="block rounded-[8px] border border-d8-border bg-d8-surface-1 px-4 py-4 hover:border-d8-border-bright transition-colors duration-200"
                >
                  <p className="flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-d8-text-muted mb-1">
                    <ChevronLeft size={14} /> Previous
                  </p>
                  <p className="text-[15px] text-d8-text" style={{ fontWeight: 500 }}>
                    {prev.navLabel}
                  </p>
                  <p className="text-[13px] text-d8-text-muted leading-relaxed mt-1">
                    {prev.description}
                  </p>
                </Link>
              ) : (
                <span className="hidden md:block" />
              )}
              {next ? (
                <Link
                  to="/docs/$slug"
                  params={{ slug: next.slug }}
                  className="block rounded-[8px] border border-d8-border bg-d8-surface-1 px-4 py-4 hover:border-d8-border-bright transition-colors duration-200 text-left"
                >
                  <p className="flex items-center justify-end gap-1 text-[11px] uppercase tracking-[0.12em] text-d8-primary mb-1">
                    Next Up <ChevronRight size={14} />
                  </p>
                  <p className="text-[15px] text-d8-text text-right" style={{ fontWeight: 500 }}>
                    {next.navLabel}
                  </p>
                  <p className="text-[13px] text-d8-text-muted leading-relaxed mt-1 text-right">
                    {next.description}
                  </p>
                </Link>
              ) : (
                <span className="hidden md:block" />
              )}
            </div>
          ) : null}
        </main>
      </div>
    </div>
  )
}
