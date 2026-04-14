# Daemon8 Deployment

## NEVER PUBLISH TO CRATES.IO

This is a paid commercial product ($100/yr, unlimited devices). All workspace crates have `publish = false`.
Do NOT remove that flag. Do NOT run `cargo publish` on any workspace crate. The daemon
is distributed as a compiled binary, not source.

The only publishable package is `sdks/rust/` (the SDK client library for consumers).

## Local Development

### Building

Dev builds skip license validation entirely. The `dev` feature in `crates/daemon/Cargo.toml`
gates out the Ed25519 license check (`crates/daemon/src/license.rs`).

```bash
# Build and install to ~/.cargo/bin/daemon8
cargo install --path crates/daemon --force --features dev

# Or just build without installing (for testing)
cargo build -p daemon8 --features dev
```

Without `--features dev`, `cargo install` builds a release binary that demands a real
license key validated against `daemon8.ai/api/validate`. You will get:
```
Error: No license key found. Set DAEMON8_LICENSE_KEY env var...
```

Note: `cargo run` (debug profile) also skips license checks via `#[cfg(not(debug_assertions))]`,
so `cargo run -p daemon8 -- serve` works without the dev feature.

### Service Management

The daemon can run as a system service that starts on boot and auto-restarts on crash.

```bash
daemon8 install     # register + start the service
daemon8 uninstall   # stop + remove the service
```

| Platform | Service type | File location |
|----------|-------------|---------------|
| macOS | launchd user agent | `~/Library/LaunchAgents/dev.daemon8.daemon.plist` |
| Linux | systemd user unit | `~/.config/systemd/user/daemon8.service` |

The launchd plist uses `KeepAlive: true`, which means **`kill <pid>` does not stop the
daemon** -- launchd immediately respawns it. You must use `daemon8 uninstall` or
`launchctl unload ~/Library/LaunchAgents/dev.daemon8.daemon.plist`.

The generated service only passes `serve` as the argument. Chrome, ADB, and all other
options are configured via `config.toml`, not service file arguments.

### Upgrading

Full procedure to upgrade a running dev daemon:

```bash
# 1. Optional: backup current binary
cp ~/.cargo/bin/daemon8 ~/.cargo/bin/daemon8.bak

# 2. Stop and remove service
daemon8 uninstall

# 3. Build and install new binary
cargo install --path crates/daemon --force --features dev

# 4. Re-register and start service
daemon8 install

# 5. Verify
daemon8 status
```

Quick rollback:
```bash
daemon8 uninstall
cp ~/.cargo/bin/daemon8.bak ~/.cargo/bin/daemon8
daemon8 install
```

### Configuration

Config file location (via `directories::ProjectDirs::from("dev", "daemon8", "daemon8")`):

| Platform | Path |
|----------|------|
| macOS | `~/Library/Preferences/dev.daemon8.daemon8/config.toml` |
| Linux | `~/.config/dev/daemon8/daemon8/config.toml` |

Priority: defaults < config.toml < environment variables < CLI args.

Environment variables use `DAEMON8_` prefix with double-underscore for nesting:
```bash
DAEMON8_SERVER__PORT=9090
DAEMON8_CHROME__AUTO_CONNECT=true
DAEMON8_LOGGING__LEVEL=debug
```

Key options and defaults:

| Section | Field | Default | Description |
|---------|-------|---------|-------------|
| server | port | 9077 | HTTP server port |
| server | host | 127.0.0.1 | Bind address |
| storage | retention | 1h | Observation TTL. Format: `{n}{s\|m\|h}` (e.g. `30s`, `5m`, `1h`, `24h`) |
| storage | path | (platform default) | SQLite database directory |
| chrome | auto_connect | false | Connect to Chrome on startup |
| chrome | endpoint | http://localhost:9222 | Chrome DevTools Protocol URL |
| adb | enabled | true | Monitor ADB devices |
| adb | server_addr | 127.0.0.1:5037 | ADB server address |
| adb | scan_interval_secs | 10 | Device discovery interval |
| mcp | stdio | true | Enable MCP stdio transport |
| mcp | http | false | Enable MCP HTTP transport |
| ingestion.udp | enabled | false | UDP ingestion listener |
| ingestion.unix | enabled | false | Unix socket listener |
| storage | screenshot_retention | 30m | Screenshot file TTL. Same format as retention. `0` to disable |
| logging | level | info | Log level (trace/debug/info/warn/error) |
| logging | stderr | true | Log to stderr |
| logging | max_log_files | 5 | Daily log rotation retention |

Print resolved config: `daemon8 config`

### Chrome Connection

Chrome auto-connect is configured via `config.toml`, not the service plist:

```toml
[chrome]
auto_connect = true
endpoint = "http://localhost:9222"
```

Alternatively, connect at runtime:
```bash
daemon8 connect http://localhost:9222
```

Or via MCP tool: `debug_connect { chrome_endpoint: "http://localhost:9222" }`

Chrome must be launched with remote debugging enabled:
```bash
# macOS
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222
```

### Troubleshooting

**Port 9077 in use** (orphaned daemon):
```bash
lsof -ti :9077 | xargs kill    # kill whatever holds the port
daemon8 uninstall              # clean up stale service
daemon8 install                # fresh start
```

**License error on dev build**: the binary was built without `--features dev`. Rebuild:
```bash
cargo install --path crates/daemon --force --features dev
```

**Orphaned processes**:
```bash
pgrep -fl daemon8              # find all daemon processes
daemon8 uninstall              # remove service (stops respawning)
pkill -f daemon8               # kill stragglers
```

**Logs**:
```bash
daemon8 logs                   # print path to latest log file
daemon8 logs -f                # tail -f the latest log
```

Log directory: `~/Library/Application Support/dev.daemon8.daemon8/logs/` (macOS),
`~/.local/share/dev/daemon8/daemon8/logs/` (Linux).

## Production Distribution

Users purchase at daemon8.ai -> Stripe checkout -> receive license key via email
-> run install script that downloads the binary and injects the license key.

```
Purchase flow:
  daemon8.ai -> Stripe -> webhook creates license row -> email with install URL

Install flow:
  curl -fsSL https://daemon8.ai/install/<KEY> | sh
  -> downloads binary from daemon8.ai/releases/latest/
  -> writes license key to ~/.config/daemon8/config.toml
  -> daemon validates key against POST /products/daemon8/api/validate on first run
```

## Related Project

The marketing site, license server, and install script serving live in a separate repo:
`~/Code/Me/HavyTech/havytech-web` (deployed to daemon8.ai)

That project handles:
- Product page and Stripe checkout
- `POST /products/daemon8/api/validate` (Ed25519 token signing)
- `GET /install/:key` (install script with license key injected)
- Stripe webhooks (license row creation in Supabase saas-backend)

Ed25519 signing keys: 1Password > `Havy` vault > `Daemon8 | License Signing Keys`
Stripe config: 1Password > `Havy` vault > `Stripe | Daemon8 PROD`

## Server Infrastructure

The havy.tech droplet hosts both the marketing site and Daemon8's release files.

- **Droplet**: SSH alias `havytech`, IP 143.110.235.236 (reserved: 134.199.186.231)
- **OS**: Ubuntu 24.04 LTS, 2GB RAM, SFO3
- **Caddy**: v2.11.2 with Cloudflare DNS plugin, systemd service
- **Caddyfile**: `/etc/caddy/Caddyfile`
- **Cloudflare token**: `/etc/caddy/env` (`CF_API_TOKEN`, root-only, 0600)
- **Node.js**: v20.20.0, **Bun**: v1.3.11, **PM2**: v6.0.14

### Caddy Configuration

`daemon8.ai` has its own site block, separate from the `havy.tech` marketing site.
Caddy handles TLS automatically via Cloudflare DNS-01 ACME challenges (the Cloudflare DNS
plugin is already installed on this server).

```caddy
daemon8.ai {
    tls {
        dns cloudflare {env.CF_API_TOKEN}
    }

    handle_path /releases/* {
        root * /var/www/daemon8.ai/releases
        file_server browse
    }

    reverse_proxy localhost:<PORT> {
        header_up X-Real-IP {remote_host}
        header_up X-Forwarded-For {remote_host}
        header_up X-Forwarded-Proto {scheme}
    }
}
```

Replace `<PORT>` with the app server port (e.g., 3001 if havy.tech marketing runs on 3000).

### DNS

- `daemon8.ai` CNAME -> `havy.tech` (Cloudflare proxied)
- `havy.tech` A -> `134.199.186.231` (Cloudflare proxied)
- Zone ID: `3830392888f721e5e8eb661e31601b77`
- Cloudflare API token: 1Password > `Havy` vault > `Cloudflare Token | Havy Admin`

### Static File Paths

Release binaries are served by Caddy's `file_server` at `/var/www/daemon8.ai/releases/`:

```
/var/www/daemon8.ai/releases/
├── latest -> v0.1.0/
├── v0.1.0/
│   ├── daemon8-x86_64-apple-darwin.tar.gz
│   ├── daemon8-aarch64-apple-darwin.tar.gz
│   ├── daemon8-x86_64-unknown-linux-gnu.tar.gz
│   ├── daemon8-aarch64-unknown-linux-gnu.tar.gz
│   └── daemon8-x86_64-pc-windows-msvc.zip
└── ...
```

## Binary Releases

GitHub Actions builds 5 targets on `v*` tag push:
- x86_64-apple-darwin (macOS Intel)
- aarch64-apple-darwin (macOS ARM)
- x86_64-unknown-linux-gnu (Linux Intel)
- aarch64-unknown-linux-gnu (Linux ARM)
- x86_64-pc-windows-msvc (Windows)

Binaries are uploaded via SCP to the daemon8.ai droplet at
`/var/www/daemon8.ai/releases/<version>/` with a `latest` symlink.

Requires GitHub secrets: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_KEY`.

## Tagging a Release

```bash
git tag v0.1.0
git push origin v0.1.0
```

The release workflow triggers automatically.

## SDK Publishing

SDKs are published separately via `sdk-*` tags:

```bash
git tag sdk-all-0.1.0    # publish all SDKs
git tag sdk-rust-0.1.0   # publish Rust SDK only
git tag sdk-js-0.1.0     # publish JS SDK only
git push origin --tags
```

| SDK | Registry | Secret Required |
|-----|----------|-----------------|
| JS | npm | NPM_TOKEN |
| Python | PyPI | trusted publisher (OIDC) |
| Rust | crates.io | CARGO_REGISTRY_TOKEN |
| PHP | Packagist | PACKAGIST_USER, PACKAGIST_TOKEN |
| .NET | NuGet | NUGET_API_KEY |

## License Validation

The daemon embeds an Ed25519 public key at compile time (`crates/daemon/keys/public.key`).
On first run, it contacts the license server, receives a signed token, and stores it
locally. Subsequent starts verify the token offline. Tokens refresh 7 days before expiry.

If the signing keypair is ever rotated, both the daemon binary AND the server env var
must be updated simultaneously. The public key in this repo and the private key in
1Password are a matched pair generated 2026-03-30.

## Manual Asset Synchronization

Since large media files (`*.mov`, `*.mp4`) are git-ignored in the marketing project, they must be manually synchronized to the server whenever they are updated.

```bash
# Sync all public assets including videos
scp -r marketing/public/* havytech:/var/www/daemon8.ai/marketing/public/

# Then rebuild on the server to ensure they end up in dist/client
ssh havytech "cd /var/www/daemon8.ai/marketing && npm run build && pm2 restart daemon8-web"
```
