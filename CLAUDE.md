# Daemon8

Runtime observation layer for AI coding agents. Gives terminal-based LLMs real-time visibility into running applications and browsers.

## Repository Structure

This is a multi-project monorepo. Each subdirectory is designed to become its own repo/submodule.

```
daemon/      -- Rust workspace (the daemon binary and all crates)
sdks/        -- Language SDKs (Python, JS, PHP, .NET, Rust) -- independent of workspace
marketing/   -- daemon8.ai marketing site (TanStack Start + React 19)
.aimind/     -- Project brain (Obsidian vault symlink, one level above all projects)
```

## Per-Project Details

### daemon/ (Rust workspace)

Eight-crate workspace + 1 tool binary. See `daemon/CLAUDE.md` (if created) or the plan spec at `.aimind/plans/mvp-spec.md`.

```bash
cd daemon && cargo run -p daemon8 -- serve               # start daemon
cd daemon && cargo test --workspace                       # tests
cd daemon && cargo clippy --workspace                     # must be zero warnings
```

**NEVER PUBLISH TO CRATES.IO** -- every workspace crate has `publish = false`. The only publishable Rust package is `sdks/rust/`.

### sdks/ (Language SDKs)

Five language SDKs: `js/`, `php/`, `python/`, `rust/`, `dotnet/`. Each publishes to its respective package registry. The Rust SDK lives outside the daemon workspace.

### marketing/ (daemon8.ai)

TanStack Start + React 19 SSR app. Semantic CSS (no Tailwind). Includes Stripe checkout, license validation API, and webhook handling.

```bash
cd marketing && npm run dev     # dev server on :3000
cd marketing && npm run build   # production build
```

Env vars needed: see `marketing/.env.example`.

## Branding

Product name: **Daemon8**. Domain: **daemon8.ai**. Rust crates use `daemon8-*` prefix. Binary is `daemon8`.

## Key Context

- **Storage**: rusqlite with WAL mode
- **MCP SDK**: rmcp v1.2 (Anthropic official)
- **CDP**: raw WebSocket + serde_json::Value (replaced chromiumoxide)
- **License signing**: Ed25519 keys in 1Password (`Havy` vault > `Daemon8 | License Signing Keys`)
- **Research**: `.aimind/context/research-2026-03-23.md`

## Before Working

Read `.aimind/context/` for the most recent session continuation doc.

## GitHub Actions

While this is a monorepo, each subdirectory has its own `.github/workflows/` prepared for the eventual submodule split. Root-level `.github/workflows/` contains dispatcher workflows that route to the correct subdirectory.

- `daemon-ci.yml` -- Rust CI (test, clippy, fmt) on `daemon/**` changes
- `daemon-release.yml` -- Binary builds + deploy on `v*` tags
- `sdks-publish.yml` -- SDK publishing on `sdk-*` tags

## Server Infrastructure

- **Droplet**: SSH alias `havytech`, IP 143.110.235.236
- **Caddy**: reverse proxy with Cloudflare DNS-01 TLS
- **Binary releases**: `/var/www/daemon8.ai/releases/`
- **DNS**: `daemon8.ai` (Cloudflare)

## Conventions

- `Observation` is the universal type across all crates
- Store accessed via `Arc<dyn StateModel>` -- never import rusqlite outside `store` crate
- Logging to stderr (stdout reserved for MCP stdio transport)
- Rust edition 2024
- Commit messages: one-liner only

## Skills

- `/1st-principles-software-architect-and-rust-engineer` for architectural decisions
- `/dioxus-multi-binary-server-client-expert` for future dashboard work
- `/dioxus-ai-browser-frontend` for future agent visualization
