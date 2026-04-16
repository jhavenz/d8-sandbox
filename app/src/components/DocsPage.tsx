import { useMemo, useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Menu, X } from "lucide-react";
import { Wordmark } from "./Wordmark";
import {
  DOCS_GROUPS,
  DOCS_PAGES,
  DOCS_PAGE_BY_SLUG,
  type DocsGroup,
  type DocsPage,
} from "#/content/docs";

type DocsParams = {
  slug?: string;
};

const GROUP_GUIDANCE: Record<DocsGroup["id"], string> = {
  "start-here": "Read first",
  "user-guide": "Put it to work",
  reference: "Look up exact details",
};

function groupPages(group: DocsGroup): DocsPage[] {
  return DOCS_PAGES.filter((page) => page.group === group.id);
}

function DocsLanding() {
  const startHerePages = groupPages(DOCS_GROUPS[0]);

  return (
    <>
      <h1 className="text-[28px] md:text-[36px] font-sans text-d8-text tracking-[-0.02em] mb-2">
        Scattered logs have been the norm...
      </h1>
      <p className="text-[18px] md:text-[20px] font-sans text-d8-text-muted tracking-[-0.01em] mb-5">
        Most developers rarely stop to examine the system they've grown used to.
      </p>
      <blockquote className="mb-7 border-l-2 border-d8-primary/50 pl-4 md:pl-5">
        <p className="text-[11px] uppercase tracking-[0.12em] text-d8-primary mb-2" style={{ fontWeight: 500 }}>
          Defined Term
        </p>
        <p className="text-[16px] md:text-[18px] text-d8-text mb-2" style={{ fontWeight: 500 }}>
          Log Relay Tax
        </p>
        <p className="text-[14px] text-d8-text-muted leading-relaxed">
          The continual time cost of seeking, remembering, locating, traversing, and copying
          logs, errors, and other runtime output across the subsystems involved in a problem,
          including knowing what to pull, what to combine, and where all those output locations
          live in the first place.
        </p>
      </blockquote>

      <p className="text-[15px] text-d8-text-muted leading-relaxed mb-4">
        Conventional logging made sense in a different world. Humans were the
        only readers. Disk was cheap. Apps wrote to files, and files were good
        enough. Then the pattern hardened into convention. Nginx got its own
        file. The worker got its own file. The cron job, the legacy service, the
        thing added six months ago, the thing nobody wants to touch, all of it
        scattered across the machine in different formats with different
        timestamps and different rules for finding what matters.
      </p>
      <p className="text-[15px] text-d8-text-muted leading-relaxed mb-4">
        That used to feel normal. To understand one failure, you need to
        remember which file to check, which host it lives on, which date format
        it uses, which rotation scheme buried yesterday's line, which{" "}
        <code className="font-mono text-d8-text text-[13px]">grep</code>{" "}
        incantation surfaces the truth, or which separate log product makes you
        learn its own query language just to answer a simple question. This is
        not edge-case pain. This is the relay tax we've all paid and rarely
        stopped to question.
      </p>
      <p className="text-[15px] text-d8-text-muted leading-relaxed mb-4">
        Agentic development exposes how broken that model really is. An agent
        can absorb your codebase in seconds. It still can't see what your system
        is doing unless you carry the evidence over by hand. So you relay. You
        copy stack traces. You paste browser output. You summarize what happened
        in one tool for another that could be seeing it directly. The human
        became the bridge because the tooling never caught up.
      </p>
      <p className="text-[15px] text-d8-text-muted leading-relaxed mb-10">
        Daemon8 flips this paradigm. Output from apps, services, browsers,
        devices, and even agent sessions all belong in one local, durable,
        queryable stream, exposed through HTTP/MCP so it stays cross-platform,
        language-agnostic, and framework-agnostic by design. Not another file.
        Not another pane. Not another translation step that requires a human in
        the loop. And when you intentionally expose it through a reverse proxy,
        that same stream can become remotely visible too, turning the network
        itself into usable context for more advanced workflows. This is one
        shared stream, so the context is already there when your tools need it.
        Daemon8 is one shared stream that unlocks the power of patterns like
        CQRS, local or otherwise.
      </p>
      <p className="text-[12px] text-d8-text-muted/70 leading-relaxed mb-10 italic">
        A small nod to the Philotic Web in the Enderverse; it's a true
        inspiration.
      </p>

      <p
        className="text-[11px] uppercase tracking-[0.12em] text-d8-primary mb-4"
        style={{ fontWeight: 500 }}
      >
        Where To Begin
      </p>
      <div className="space-y-2">
        {startHerePages.map((page, index) => (
          <Link
            key={page.slug}
            to="/docs/$slug"
            params={{ slug: page.slug }}
            className="flex items-start gap-4 rounded-[8px] border border-d8-border bg-d8-surface-1 px-4 py-4 hover:border-d8-border-bright transition-colors duration-200"
          >
            <span className="text-[11px] uppercase tracking-[0.1em] text-d8-text-muted/60 pt-[3px] w-12 shrink-0">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div>
              <p
                className="text-[14px] text-d8-text mb-0.5"
                style={{ fontWeight: 500 }}
              >
                {page.title}
              </p>
              <p className="text-[13px] text-d8-text-muted leading-relaxed">
                {page.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

function DocsNotFound() {
  return (
    <div className="py-16">
      <h1 className="text-[28px] font-sans text-d8-text tracking-[-0.02em] mb-3">
        Docs page not found
      </h1>
      <p className="text-[15px] text-d8-text-muted leading-relaxed">
        The page you requested could not be found. Use the sidebar to jump to
        one of the current docs pages.
      </p>
    </div>
  );
}

export function DocsPage() {
  const params = useParams({ strict: false }) as DocsParams;
  const slug = params.slug;
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const page = slug ? DOCS_PAGE_BY_SLUG[slug] : undefined;
  const activeIndex = page
    ? DOCS_PAGES.findIndex((entry) => entry.slug === page.slug)
    : -1;
  const prev = activeIndex > 0 ? DOCS_PAGES[activeIndex - 1] : null;
  const next =
    activeIndex >= 0 && activeIndex < DOCS_PAGES.length - 1
      ? DOCS_PAGES[activeIndex + 1]
      : null;

  const groupedPages = useMemo(
    () =>
      DOCS_GROUPS.map((group) => ({
        group,
        pages: DOCS_PAGES.filter((entry) => entry.group === group.id),
      })),
    [],
  );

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

      <div className="mx-auto max-w-[1040px] md:flex">
        {sidebarOpen && (
          <div
            className="fixed inset-0 top-16 z-40 bg-d8-bg/70 backdrop-blur-[4px] md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside
          className={[
            "border-r border-d8-border p-4 overflow-y-auto",
            "md:block md:w-[250px] md:shrink-0 md:sticky md:top-16 md:h-[calc(100vh-64px)]",
            sidebarOpen
              ? "fixed top-16 left-0 z-50 w-[280px] h-[calc(100vh-64px)] bg-d8-bg"
              : "hidden",
          ].join(" ")}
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
                !slug
                  ? "bg-d8-surface-2 text-d8-primary"
                  : "text-d8-text-muted hover:text-d8-text"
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
                          ? "bg-d8-surface-2 text-d8-primary"
                          : "text-d8-text hover:bg-d8-surface-1 hover:text-d8-primary"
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

        <main className="w-full flex-1 min-w-0 px-4 md:px-8 py-8">
          <div className="mx-auto max-w-[760px] md:max-w-none">
          <p className="text-[12px] text-d8-text-muted mb-6">
            <Link
              to="/docs"
              className="hover:text-d8-text transition-colors duration-200"
            >
              Docs
            </Link>
            {page ? (
              <>
                <span className="mx-1.5">/</span>
                <span>{page.title}</span>
              </>
            ) : null}
          </p>

          {!slug ? (
            <DocsLanding />
          ) : page ? (
            <>
              <h1 className="text-[28px] md:text-[36px] font-sans text-d8-text tracking-[-0.02em] mb-2">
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
                  <p
                    className="text-[15px] text-d8-text"
                    style={{ fontWeight: 500 }}
                  >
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
                  <p
                    className="text-[15px] text-d8-text text-right"
                    style={{ fontWeight: 500 }}
                  >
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
          </div>
        </main>
      </div>
    </div>
  );
}
