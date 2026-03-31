# DaemonAI

A runtime observation layer for AI coding agents. Gives terminal-based LLMs real-time visibility into running applications and browsers.

## Architecture

Six-crate Rust workspace. See `.aimind/plans/mvp-spec.md` for full specification.

```
crates/types/    -- shared types (Observation, Filter, Origin), no heavy deps
crates/store/    -- StateModel trait + rusqlite WAL implementation
crates/ingest/   -- Axum HTTP POST ingestion endpoint
crates/chrome/   -- CDP bridge via chromiumoxide (console + network)
crates/mcp/      -- MCP tool server via rmcp (stdio + HTTP/SSE)
crates/daemon/   -- binary entrypoint, CLI args, lifecycle management
```

## Key Context

- **Storage**: rusqlite with WAL mode. ADR: `.aimind/decisions/001-storage-rusqlite.md`
- **MCP SDK**: rmcp v1.2.0 (official Anthropic). ADR: `.aimind/decisions/002-mcp-rmcp.md`
- **CDP**: chromiumoxide for connecting to existing Chrome instances
- **Research**: `.aimind/context/research-2026-03-23.md` has all URLs and code patterns

## Before Working

Read `.aimind/context/` for the most recent session continuation doc. The research context doc has exact API patterns, crate versions, and reference file locations for every dependency.

## NEVER PUBLISH TO CRATES.IO

This is a paid commercial product. Every workspace crate has `publish = false` in its
Cargo.toml. Do NOT remove that flag. Do NOT run `cargo publish` on any workspace crate.
The only publishable Rust package is `sdks/rust/` (the SDK client library), which lives
outside the workspace.

The daemon binary is distributed as a compiled binary via the install script served by
daemonai.havy.tech after purchase. Source code must never be published to a public
package registry.

## Conventions

- `Observation` is the universal type that crosses all crate boundaries
- All crates depend on `types` for shared types
- Store is accessed via `Arc<dyn StateModel>` -- never import rusqlite outside `store` crate
- Logging goes to stderr (stdout reserved for MCP stdio transport)
- Rust edition 2024

## Build & Run

```bash
cargo run -p daemonai -- serve                              # start daemon on :9077
cargo run -p daemonai -- serve --chrome http://localhost:9222  # with Chrome connection
cargo test --workspace                                       # all tests
cargo clippy --workspace                                     # must be zero warnings
```

## MCP Configuration

Two transport modes. HTTP is recommended for multi-session (multiple AI clients sharing one daemon).

```json
// HTTP transport (multi-session, daemon must be running)
{ "type": "http", "url": "http://localhost:9077/mcp" }

// stdio transport (single session, auto-starts daemon)
{ "type": "stdio", "command": "daemonai", "args": ["serve", "--chrome", "http://localhost:9222"] }
```

Works with any MCP client: Claude Code, VS Code, Cursor, or custom.

## Logging

File logging is always on for `serve`. Daily rotation, 5 files retained.

```bash
daemonai logs              # print path to latest log file
daemonai logs -f           # tail -f the latest log file
```

Default log dir: `~/Library/Application Support/dev.daemonai.daemonai/logs/` (macOS).

Config file (`[logging]` section):
- `level`: trace/debug/info/warn/error (default: info)
- `file`: log directory path (empty = platform default)
- `stderr`: true/false (default: true)
- `max_log_files`: number of daily logs to retain (default: 5)

CLI overrides: `--log-dir`, `--log-level`, `--no-stderr`, `-v` (sets debug).

## Related Projects

**daemonai.havy.tech** (marketing + license server): `~/Code/Me/HavyTech/havytech-web`
- Product page source: `src/routes/_layout/products/daemonai/index.tsx`
- Product page CSS: `src/styles/daemonai.css`
- Serves the product page, Stripe checkout, license validation API, and install scripts
- License endpoint: `POST /products/daemonai/api/validate`
- Install script: `GET /install/:key` (injects license key into install.sh)
- Stripe webhook creates license rows in Supabase (saas-backend project)
- Ed25519 private key is in 1Password: `Havy` vault > `DaemonAI | License Signing Keys`

Changes to the daemon's license protocol, token format, or install flow require
coordinated changes in both repositories.

## Server Infrastructure

The havy.tech droplet runs Caddy as its reverse proxy. `daemonai.havy.tech` has its own
site block in `/etc/caddy/Caddyfile`.

- **Droplet**: SSH alias `havytech`, IP 143.110.235.236 (reserved: 134.199.186.231)
- **Caddy**: v2.11.2 with Cloudflare DNS plugin, config at `/etc/caddy/Caddyfile`
- **TLS**: Caddy automatic HTTPS via Cloudflare DNS-01 ACME challenge
- **Cloudflare token**: `/etc/caddy/env` (`CF_API_TOKEN`, root-only)
- **Binary releases**: served as static files from `/var/www/daemonai.havy.tech/releases/`
- **DNS**: `daemonai.havy.tech` CNAME -> `havy.tech` (Cloudflare proxied)

Caddy site block structure:
```
daemonai.havy.tech {
    tls { dns cloudflare {env.CF_API_TOKEN} }
    handle_path /releases/* { root * /var/www/daemonai.havy.tech/releases; file_server browse }
    reverse_proxy localhost:<PORT>
}
```

The app port should differ from the havy.tech marketing site (which runs on :3000).
Release binaries are uploaded via SCP in the GitHub Actions release workflow.

## Skills

When implementing, invoke these skills as needed:
- `/1st-principles-software-architect-and-rust-engineer` for architectural decisions
- `/dioxus-multi-binary-server-client-expert` for future dashboard work
- `/dioxus-ai-browser-frontend` for future agent visualization
