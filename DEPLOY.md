# DaemonAI Deployment

## NEVER PUBLISH TO CRATES.IO

This is a paid commercial product ($50/yr). All workspace crates have `publish = false`.
Do NOT remove that flag. Do NOT run `cargo publish` on any workspace crate. The daemon
is distributed as a compiled binary, not source.

The only publishable package is `sdks/rust/` (the SDK client library for consumers).

## Distribution Model

Users purchase at daemonai.havy.tech -> Stripe checkout -> receive license key via email
-> run install script that downloads the binary and injects the license key.

```
Purchase flow:
  daemonai.havy.tech -> Stripe -> webhook creates license row -> email with install URL

Install flow:
  curl -fsSL https://daemonai.havy.tech/install/<KEY> | sh
  -> downloads binary from daemonai.havy.tech/releases/latest/
  -> writes license key to ~/.config/daemonai/config.toml
  -> daemon validates key against POST /products/daemonai/api/validate on first run
```

## Related Project

The marketing site, license server, and install script serving live in a separate repo:
`~/Code/Me/HavyTech/havytech-web` (deployed to daemonai.havy.tech)

That project handles:
- Product page and Stripe checkout
- `POST /products/daemonai/api/validate` (Ed25519 token signing)
- `GET /install/:key` (install script with license key injected)
- Stripe webhooks (license row creation in Supabase saas-backend)

Ed25519 signing keys: 1Password > `Havy` vault > `DaemonAI | License Signing Keys`
Stripe config: 1Password > `Havy` vault > `Stripe | DaemonAI PROD`

## Server Infrastructure

The havy.tech droplet hosts both the marketing site and DaemonAI's release files.

- **Droplet**: SSH alias `havytech`, IP 143.110.235.236 (reserved: 134.199.186.231)
- **OS**: Ubuntu 24.04 LTS, 2GB RAM, SFO3
- **Caddy**: v2.11.2 with Cloudflare DNS plugin, systemd service
- **Caddyfile**: `/etc/caddy/Caddyfile`
- **Cloudflare token**: `/etc/caddy/env` (`CF_API_TOKEN`, root-only, 0600)
- **Node.js**: v20.20.0, **Bun**: v1.3.11, **PM2**: v6.0.14

### Caddy Configuration

`daemonai.havy.tech` has its own site block, separate from the `havy.tech` marketing site.
Caddy handles TLS automatically via Cloudflare DNS-01 ACME challenges (the Cloudflare DNS
plugin is already installed on this server).

```caddy
daemonai.havy.tech {
    tls {
        dns cloudflare {env.CF_API_TOKEN}
    }

    handle_path /releases/* {
        root * /var/www/daemonai.havy.tech/releases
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

- `daemonai.havy.tech` CNAME -> `havy.tech` (Cloudflare proxied)
- `havy.tech` A -> `134.199.186.231` (Cloudflare proxied)
- Zone ID: `3830392888f721e5e8eb661e31601b77`
- Cloudflare API token: 1Password > `Havy` vault > `Cloudflare Token | Havy Admin`

### Static File Paths

Release binaries are served by Caddy's `file_server` at `/var/www/daemonai.havy.tech/releases/`:

```
/var/www/daemonai.havy.tech/releases/
├── latest -> v0.1.0/
├── v0.1.0/
│   ├── daemonai-x86_64-apple-darwin.tar.gz
│   ├── daemonai-aarch64-apple-darwin.tar.gz
│   ├── daemonai-x86_64-unknown-linux-gnu.tar.gz
│   ├── daemonai-aarch64-unknown-linux-gnu.tar.gz
│   └── daemonai-x86_64-pc-windows-msvc.zip
└── ...
```

## Binary Releases

GitHub Actions builds 5 targets on `v*` tag push:
- x86_64-apple-darwin (macOS Intel)
- aarch64-apple-darwin (macOS ARM)
- x86_64-unknown-linux-gnu (Linux Intel)
- aarch64-unknown-linux-gnu (Linux ARM)
- x86_64-pc-windows-msvc (Windows)

Binaries are uploaded via SCP to the daemonai.havy.tech droplet at
`/var/www/daemonai.havy.tech/releases/<version>/` with a `latest` symlink.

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
