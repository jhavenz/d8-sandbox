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
