# Daemon8

Runtime observation layer for AI coding agents. Gives terminal-based LLMs real-time visibility into running applications and browsers.

## Repository Structure

This is a multi-project monorepo. Each subdirectory is designed to become its own repo/submodule.

```
daemon/      -- Rust workspace (the daemon binary and all crates)
sdks/        -- Language SDKs (Python, JS, PHP, .NET, Rust) -- independent of workspace
app/         -- daemon8.ai frontend (TanStack Start + React 19, SSR)
backend/     -- Laravel 13 API (auth, licensing, Stripe, database)
.aimind/     -- Project brain (Obsidian vault symlink, one level above all projects)
```

## Per-Project Details

### daemon/ (Rust workspace)

Eight-crate workspace + 1 tool binary. See `daemon/CLAUDE.md` (if created) or the plan spec at `.aimind/plans/mvp-spec.md`.

```bash
cd daemon && cargo run -p daemon8 -- serve               # start daemon
cd daemon && cargo test --workspace -- --test-threads=1   # tests (sequential required)
cd daemon && cargo clippy --workspace                     # must be zero warnings
```

**NEVER PUBLISH TO CRATES.IO** -- every workspace crate has `publish = false`. The only publishable Rust package is `sdks/rust/`.

### sdks/ (Language SDKs)

Five language SDKs: `js/`, `php/`, `python/`, `rust/`, `dotnet/`. Each publishes to its respective package registry. The Rust SDK lives outside the daemon workspace.

### backend/ (Laravel API)

Laravel 13 API. Handles auth (Google/GitHub OAuth via Socialite), licensing, Stripe billing, license validation with Ed25519 signing, and email via Resend. Direct Postgres (DigitalOcean Managed).

```bash
cd backend && php artisan serve --port=8977    # dev server
cd backend && php artisan migrate              # run migrations
```

### app/ (daemon8.ai frontend)

TanStack Start + React 19 SSR app. Semantic CSS (no Tailwind). Pure frontend -- all API calls go to the Laravel backend via `src/lib/api.ts`. No direct database access, no Stripe SDK, no auth logic.

```bash
cd app && npm run dev     # dev server on :3000
cd app && npm run build   # production build
```

Env vars needed: just `LARAVEL_API_URL` and `SITE_URL`. See `app/.env.example`.

## Branding

Product name: **Daemon8**. Domain: **daemon8.ai**. Company: **Havy.tech LLC**. Rust crates use `daemon8-*` prefix. Binary is `daemon8`.

Logo and brand assets: `branding-kit/` -- PNG exports in `mark/` (marks only), `wordmark/` (logo + text lockup, dark/light/transparent at 48/96/192/384px heights), `social/` (OG images, avatars, covers). SVG sources in `svg/`. Favicon at `branding-kit/favicon.ico`. Marketing site copies needed assets to `marketing/public/`.

## Key Context

- **Storage**: rusqlite with WAL mode
- **MCP SDK**: rmcp v1.2 (Anthropic official)
- **CDP**: raw WebSocket + serde_json::Value (replaced chromiumoxide) — reattach algorithm: `50-projects/daemonai/reference/chrome-cdp-connection-algorithm.md`
- **License signing**: Ed25519 keys in 1Password (`Havy` vault > `Daemon8 | License Signing Keys`)
- **Research**: `.aimind/context/research-2026-03-23.md`

## Message Guardrails

- Lead with the familiar pain: runtime output is scattered across files, consoles, browser tooling, devices, and agent sessions.
- Daemon8 is the convergence point: one local, durable, queryable stream for debugging and agent work.
- Public Free / Pro framing stays simple: Free observes and queries; Pro commands and controls.
- Multi-agent messaging should stay practical: Daemon8 is not the framework, but the shared stream makes coordination trivial.
- Terminal visuals should show conversation and coordination, not raw log ingestion happening in the terminal.

## Before Working

Read `.aimind/context/` for the most recent session continuation doc.

## GitHub Actions

While this is a monorepo, each subdirectory has its own `.github/workflows/` prepared for the eventual submodule split. Root-level `.github/workflows/` contains dispatcher workflows that route to the correct subdirectory.

- `daemon-ci.yml` -- Rust CI (test, clippy, fmt) on `daemon/**` changes
- `daemon-release.yml` -- Binary builds + deploy on `v*` tags
- `sdks-publish.yml` -- SDK publishing on `sdk-*` tags

## Deployment

**ALWAYS read `.aimind/DEPLOY.md` before ANY deployment discussion, change, or action.** Full server layout, Caddy config, deploy commands, secrets, and rollback procedures.

- **Server**: SSH alias `havytech`, IP 143.110.235.236
- **Database**: DigitalOcean Managed Postgres
- **Caddy**: `/api/*` -> Laravel (port 8977), `/*` -> TanStack Start (port 3006), `/releases/*` -> static files
- **DNS**: `daemon8.ai` on Cloudflare

## Library-First Policy

Before writing any non-trivial logic, find a proven library for it. Custom code is the last resort, not the default.

| Stack | Where to look first |
|-------|---------------------|
| `app/` (TanStack Start + React 19) | npm/JSR -- TanStack ecosystem, then community-vetted packages |
| `backend/` (Laravel) | Packagist -- official Laravel packages, then reputable Composer libs |
| `daemon/` (Rust) | crates.io -- check downloads + maintenance health before adopting |

Rolling our own is only justified when: (1) no library exists, (2) the only option is unmaintained/insecure, or (3) the dependency cost clearly outweighs the implementation cost.

## App Environment Rules

### OAuth URL rule (do not break)

`OAUTH_BASE_URL` in `app/.env` decides where the browser goes when a user clicks "Continue with Google" or "Continue with GitHub":

- **Local dev**: `http://localhost:8977` (frontend `:3000` and backend `:8977` are different origins)
- **Production**: empty — Caddy proxies `/api/*` on the same origin

The code in `app/src/lib/api.ts` is deliberately simple:

```ts
const OAUTH_BASE = process.env.OAUTH_BASE_URL ?? ''
```

Do NOT add a `NODE_ENV` fallback. Do NOT infer from `LARAVEL_API_URL`. Do NOT introduce a "smart" default. Every previous "smart" fallback has resulted in production redirecting users to `localhost:8977`.

**Triage if local OAuth buttons 404**:
1. Check that `OAUTH_BASE_URL=http://localhost:8977` is in `app/.env`
2. Restart the dev server — env is read once at module-load time
3. Verify: `curl -s http://localhost:3000/login | strings | grep apiBase` → `apiBase:"http://localhost:8977"`

**Triage if production OAuth buttons redirect to localhost**:
1. `ssh havytech 'grep OAUTH_BASE_URL /var/www/daemon8.ai/app/.env'` — the value must be empty
2. If non-empty: clear it, then `ssh havytech 'pm2 restart daemon8-app'`
3. The boot log (`pm2 logs daemon8-app`) prints a `[daemon8] OAUTH_BASE_URL is "..."` error on any misconfiguration

See also: `.aimind/DEPLOY.md` §OAuth Config, `app/.env.example`, `app/server-entry.js` boot guard.

## Conventions

- `Observation` is the universal type across all crates
- Store accessed via `Arc<dyn StateModel>` -- never import rusqlite outside `store` crate
- Logging to stderr (stdout reserved for MCP stdio transport)
- Rust edition 2024
- Commit messages: one-liner only

## Expert Agents (use proactively — do not do this work inline)

Specialized agents exist for a reason. Use them instead of reasoning from scratch.

| Task | Agent |
|------|-------|
| Any non-trivial implementation plan | `Plan` subagent |
| Codebase exploration, file/symbol search | `Explore` subagent |
| Rust architecture, systems design, CDP/MCP work | `daemon8-runtime-engineer` agent |
| CDP research, web fetching, multi-step investigation | `general-purpose` agent |
| Rust architecture + first-principles design | `/1st-principles-software-architect-and-rust-engineer` skill |
| Future dashboard (Dioxus) | `/dioxus-multi-binary-server-client-expert` skill |
| Future agent visualization | `/dioxus-ai-browser-frontend` skill |

**Rule**: If a task matches an agent's description, use it. Do not approximate the expertise inline.
