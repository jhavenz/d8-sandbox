# Daemon8 Backend

Laravel 13 API powering daemon8.ai. Handles authentication, licensing, Stripe billing, license validation with Ed25519 signing, and transactional email.

This is one project in the daemon8 monorepo (`../`). The marketing site (TanStack Start SSR) is the only consumer of this API. The daemon binary calls one endpoint (`POST /api/validate`) directly. There is no public API for third parties.

## Dev

```bash
php artisan serve --port=8977        # dev server
composer run dev                     # server + pail logs (concurrently)
php artisan migrate                  # run migrations
php artisan tinker                   # REPL
php artisan test                     # run tests
vendor/bin/pint --dirty --format agent  # format changed PHP files
```

Port 8977 is fixed. The marketing site's `LARAVEL_API_URL` points here. Do not change it.

## Stack

- PHP 8.4, Laravel 13, Postgres (DigitalOcean Managed)
- Laravel Socialite (Google + GitHub OAuth)
- Stripe PHP SDK (checkout, portal, webhooks)
- Resend PHP SDK (transactional email)
- Ed25519 signing via libsodium (license tokens)
- Scramble (OpenAPI docs at `/docs/api`)
- Session-based auth (database driver, NOT Sanctum/tokens)

## Architecture

### Session & Cookie Model

This API and the marketing site share the same origin (`daemon8.ai`). Caddy routes `/api/*` to Laravel (port 8977) and everything else to the marketing SSR server (port 3000). Because they share an origin, the session cookie works without CORS complexity. The marketing app's server functions forward the browser's `Cookie` header to Laravel via a `forwardCookie()` helper in `marketing/src/lib/api.ts`.

Locally, the marketing site runs on `:3001` and its SSR server functions proxy to Laravel on `:8977`. Same cookie forwarding, no CORS needed.

CORS config (`config/cors.php`) allows `SITE_URL` with credentials. The `ValidateCors` middleware on `/api/validate` sets `Access-Control-Allow-Origin: *` because the daemon binary calls this endpoint from any machine.

### Auth

Google + GitHub OAuth via Socialite (`AuthController`). Stateless OAuth redirects. On callback:
1. Check if provider account is already linked (via `user_providers` table)
2. Check if email matches an existing user (link the new provider)
3. Create new user + auto-create free license

Users can optionally set a password for email/password login (`POST /api/auth/login`). Password is only available after first signing in via OAuth.

Multi-provider: a user can link both Google and GitHub to the same account. The `user_providers` table tracks provider linkages separately from the `users` table.

### License System

Each license key is a string PK: `f_` (free) or `k_` (pro) prefix + 24 random alphanumeric chars. One license = unlimited devices. Users purchase one license per account.

- **Free**: perpetual, auto-created on first OAuth login or email registration. Key prefix `f_`. No Stripe, no expiry.
- **Pro**: $100/yr, unlimited devices. Stripe subscription. Key prefix `k_`. `expires_at` extended by 1 year on each `invoice.paid` webhook.
- **Machine tracking**: `machine` (hardware SHA256 hash) and `machine_id` (UUID v4 from setup) are recorded for analytics only -- neither blocks entitlement across devices.
- **Deactivation**: reserved for future use (e.g. lost/stolen device removal).

A user has one license covering all their devices.

### License Validation (Daemon Binary)

`POST /api/validate` with `{key, machine}`:
1. Validates key format (`f_` or `k_` prefix, max 30 chars)
2. Finds license, checks expiry (402 if expired without paid subscription)
3. Binds to machine on first call, rejects mismatched machines (403)
4. Signs a token with Ed25519 (`LicenseSigningService`) valid for 48 hours
5. Returns the signed token as `text/plain`

The daemon caches this token locally and refreshes 3x/day. The Ed25519 public key is compiled into the daemon binary. If the keypair is rotated, BOTH the daemon binary AND the `DAEMON8_LICENSE_PRIVATE_KEY` env var must be updated simultaneously.

### Stripe Integration

- `POST /api/stripe/checkout` -- creates a Stripe Checkout session for the authenticated user's first unsubscribed license, redirects to Stripe
- `POST /api/stripe/portal` -- creates a billing portal session for managing subscriptions
- `POST /api/stripe/webhook` -- handles `checkout.session.completed`, `invoice.paid`, `customer.subscription.deleted`

On checkout completion, the free license is upgraded to pro (Stripe customer/subscription IDs attached, expiry stacked +1 year). Multi-license purchases (quantity 2..10) create N local license rows all sharing the same `stripe_subscription_id`. On renewal (`invoice.paid`), ALL licenses bound to that subscription extend by 1 year using stacking math: `max(expires_at, now()) + 1 year` so renewing customers never lose unused time. On cancellation, Stripe IDs are nullified but license remains active until `expires_at`.

Webhook is idempotent: every Stripe event ID is recorded in `processed_stripe_events` inside the same DB transaction as the license mutation. Duplicate deliveries are rejected via PK constraint. See `50-projects/daemonai/reference/subscription-model.md` in the vault for the canonical billing reference.

### Email

Resend SDK via `EmailService`. Emails sent ONLY for:
- Purchase confirmation (post-checkout)
- Cancellation notice (with expiry date)
- Waitlist confirmation (double opt-in)

No marketing emails. No onboarding emails.

### Waitlist

Pre-launch signup for non-macOS users. Double opt-in via token confirmation. The daemon is macOS-only at launch. Non-Mac visitors are directed to the waitlist by the marketing site.

## Key Files

```
routes/api.php                              -- all API routes (no web routes used)
bootstrap/app.php                           -- middleware stack (session on API routes)
config/daemon8.php                          -- token_validity_hours, license_private_key, site_url, reassignment limits
config/services.php                         -- google, github, stripe, resend credentials
config/cors.php                             -- CORS for marketing site origin
app/Http/Controllers/AuthController.php     -- OAuth flow, email/password login, session
app/Http/Controllers/ValidateController.php -- daemon license validation + Ed25519 signing
app/Http/Controllers/LicenseController.php  -- license CRUD + Stripe-facing mutation routes
app/Http/Controllers/StripeController.php   -- checkout, portal, webhook handler
app/Http/Controllers/WaitlistController.php -- waitlist signup + confirmation
app/Http/Middleware/ValidateCors.php        -- wide CORS for /api/validate only
app/Services/LicenseSigningService.php      -- Ed25519 token signing (libsodium)
app/Services/LicenseService.php             -- free license creation, upgrade to pro, extend, nullify
app/Services/StripeService.php              -- Stripe API wrapper
app/Services/EmailService.php               -- Resend email sender
app/Models/User.php                         -- HasUlids, has licenses + providers
app/Models/License.php                      -- string PK (k_*), belongs to user
app/Models/UserProvider.php                 -- HasUlids, tracks OAuth provider linkages
app/Models/Waitlist.php                     -- HasUlids, waitlist entries
```

## Database

Postgres. ULIDs for `users`, `user_providers`, `waitlist`. String PK for `licenses` (the license key itself).

Tables: `users`, `user_providers`, `licenses`, `waitlist`, `sessions`, `cache`, `jobs`, `migrations`.

Migrations are ordered with `0001_01_01_*` prefix convention. The latest migration (`000005`) moved provider data from `users` to a separate `user_providers` table and added password support.

## Route Security

Two categories of routes:

1. **Authenticated (session)**: `/api/user`, `/api/auth/logout`, `/api/auth/password`, `/api/user/providers`, `/api/licenses` (index, deactivate, stripe-customer), `/api/stripe/checkout`, `/api/stripe/portal`

2. **Unauthenticated (daemon/webhook/public flows)**:
   - `/api/validate` -- wide CORS, layered throttle (60/min per IP + 6/hour per key via the `daemon-validate` named limiter). Self-authenticating via license key knowledge.
   - `/api/stripe/webhook` -- Stripe signature verification (`StripeService::constructWebhookEvent`)
   - `/api/auth/{provider}` + `/api/auth/callback/{provider}` -- OAuth flow
   - `/api/auth/login` -- throttled 5/min
   - `/api/auth/verify-email/{id}/{hash}` -- signed URL middleware
   - `/api/waitlist/*` -- public signup flow

## Business Rules

- macOS-only at launch. The backend does not enforce this; it is a marketing/distribution constraint.
- Free tier: perpetual, key prefix `f_`, no expiry, one per account. No credit card required.
- Pro tier: $100/yr, unlimited devices, key prefix `k_`. One license key per account covers all of a user's machines.
- Free license auto-created on first OAuth login or email registration. Only one free license created per user (keyed by email).
- Stripe webhook is the source of truth for subscription state. Never trust client-side claims about payment status.
- Email/password login is supplemental. Users must first sign in via OAuth, then optionally set a password.
- Cancellation does not immediately revoke access. License remains active until `expires_at`.
- The Ed25519 keypair is a critical security boundary. Private key in Laravel env, public key compiled into daemon binary. Rotation requires coordinated release.

## Conventions

- All routes are API routes (no web routes). Session middleware is prepended to the API middleware stack in `bootstrap/app.php`.
- Services are injected via method injection in controllers, not constructor injection.
- No Eloquent API Resources currently -- controllers return raw JSON. Follow existing convention unless adding API versioning.
- No Form Request classes -- validation is inline in controllers. Extract to Form Requests when validation grows complex.
- No Policies -- authorization is inline (`$license->user_id !== $request->user()->id`). Extract to Policies when authorization logic grows.
- Config values accessed via `config('daemon8.*')` and `config('services.*')`. Never use `env()` outside config files.
- License keys generated by `LicenseService::generateKey()` -- not ULIDs, not UUIDs. Custom format: `f_` (free) or `k_` (pro) + 24 random chars.
- `StripeService` sets the API key in its constructor. All Stripe interactions go through this service.
- `EmailService` catches and logs send failures silently -- email should never break the request flow.

## Laravel Boost

Boost is installed and configured (`boost.json`). The MCP server runs via `php artisan boost:mcp` (configured in `.mcp.json`).

### Using Boost Tools

- **`search-docs`**: ALWAYS search docs before making code changes. Pass `packages` array to scope (e.g., `["SOCIALITE"]`). Use broad topic queries, not package-prefixed.
- **`database-schema`**: Inspect table structure before writing migrations or modifying models. Faster than reading migration files.
- **`database-query`**: Run read-only SQL against the live database. Use instead of tinker for data inspection.
- **`get-absolute-url`**: Resolve the correct URL before sharing links with the user.
- **`application-info`**: Get app name, environment, debug status, Laravel version.
- **`last-error`**: Check recent application errors from the log.
- **`read-log-entries`**: Read structured log entries for debugging.
- **`browser-logs`**: Read browser console output (only recent entries are useful).
- **`database-connections`**: List available database connections and their config.

### Boost Maintenance

- Run `php artisan boost:update` periodically to refresh guidelines and skills to latest.
- Skills `laravel-best-practices` and `socialite-development` are registered. Activate the relevant skill when working in those domains.

## Deployment

See `../.aimind/DEPLOY.md` for full server layout, Caddy config, deploy commands, secrets, and rollback.

Quick reference:
- **Server**: `ssh havytech` (143.110.235.236)
- **Process**: PM2 running `php artisan serve --port=8977 --host=127.0.0.1`
- **Deploy**: `git pull && composer install --no-dev --optimize-autoloader && php artisan migrate --force && php artisan config:cache && php artisan route:cache && pm2 restart daemon8-api`

## Do Not

- Do not add Sanctum or token-based auth. This API uses session auth exclusively.
- Do not send emails to free-tier users. Only purchase confirmation and cancellation notices for Pro.
- Do not change port 8977. The marketing site and Caddy config depend on it.
- Do not use `env()` outside config files.
- Do not expose license private key or Stripe webhook secret in responses or logs.
- Do not add web routes. Everything is an API route with session middleware.
- Do not change the license key format (`f_` free, `k_` pro). The daemon binary validates these prefixes.
- Do not trust `expires_at` alone for paid status -- always check `stripe_subscription_id` via `hasPaidSubscription()`.
- Do not add dependencies without approval.
- Do not create documentation files unless explicitly requested.

===

<laravel-boost-guidelines>
=== foundation rules ===

# Laravel Boost Guidelines

The Laravel Boost guidelines are specifically curated by Laravel maintainers for this application. These guidelines should be followed closely to ensure the best experience when building Laravel applications.

## Foundational Context

This application is a Laravel application and its main Laravel ecosystems package & versions are below. You are an expert with them all. Ensure you abide by these specific packages & versions.

- php - 8.4
- laravel/framework (LARAVEL) - v13
- laravel/prompts (PROMPTS) - v0
- laravel/socialite (SOCIALITE) - v5
- laravel/boost (BOOST) - v2
- laravel/mcp (MCP) - v0
- laravel/pail (PAIL) - v1
- laravel/pint (PINT) - v1
- phpunit/phpunit (PHPUNIT) - v12

## Skills Activation

This project has domain-specific skills available. You MUST activate the relevant skill whenever you work in that domain—don't wait until you're stuck.

- `laravel-best-practices` — Apply this skill whenever writing, reviewing, or refactoring Laravel PHP code. This includes creating or modifying controllers, models, migrations, form requests, policies, jobs, scheduled commands, service classes, and Eloquent queries. Triggers for N+1 and query performance issues, caching strategies, authorization and security patterns, validation, error handling, queue and job configuration, route definitions, and architectural decisions. Also use for Laravel code reviews and refactoring existing Laravel code to follow best practices. Covers any task involving Laravel backend PHP code patterns.
- `socialite-development` — Manages OAuth social authentication with Laravel Socialite. Activate when adding social login providers; configuring OAuth redirect/callback flows; retrieving authenticated user details; customizing scopes or parameters; setting up community providers; testing with Socialite fakes; or when the user mentions social login, OAuth, Socialite, or third-party authentication.

## Conventions

- You must follow all existing code conventions used in this application. When creating or editing a file, check sibling files for the correct structure, approach, and naming.
- Use descriptive names for variables and methods. For example, `isRegisteredForDiscounts`, not `discount()`.
- Check for existing components to reuse before writing a new one.

## Verification Scripts

- Do not create verification scripts or tinker when tests cover that functionality and prove they work. Unit and feature tests are more important.

## Application Structure & Architecture

- Stick to existing directory structure; don't create new base folders without approval.
- Do not change the application's dependencies without approval.

## Frontend Bundling

- If the user doesn't see a frontend change reflected in the UI, it could mean they need to run `npm run build`, `npm run dev`, or `composer run dev`. Ask them.

## Documentation Files

- You must only create documentation files if explicitly requested by the user.

## Replies

- Be concise in your explanations - focus on what's important rather than explaining obvious details.

=== boost rules ===

# Laravel Boost

## Tools

- Laravel Boost is an MCP server with tools designed specifically for this application. Prefer Boost tools over manual alternatives like shell commands or file reads.
- Use `database-query` to run read-only queries against the database instead of writing raw SQL in tinker.
- Use `database-schema` to inspect table structure before writing migrations or models.
- Use `get-absolute-url` to resolve the correct scheme, domain, and port for project URLs. Always use this before sharing a URL with the user.
- Use `browser-logs` to read browser logs, errors, and exceptions. Only recent logs are useful, ignore old entries.

## Searching Documentation (IMPORTANT)

- Always use `search-docs` before making code changes. Do not skip this step. It returns version-specific docs based on installed packages automatically.
- Pass a `packages` array to scope results when you know which packages are relevant.
- Use multiple broad, topic-based queries: `['rate limiting', 'routing rate limiting', 'routing']`. Expect the most relevant results first.
- Do not add package names to queries because package info is already shared. Use `test resource table`, not `filament 4 test resource table`.

### Search Syntax

1. Use words for auto-stemmed AND logic: `rate limit` matches both "rate" AND "limit".
2. Use `"quoted phrases"` for exact position matching: `"infinite scroll"` requires adjacent words in order.
3. Combine words and phrases for mixed queries: `middleware "rate limit"`.
4. Use multiple queries for OR logic: `queries=["authentication", "middleware"]`.

## Artisan

- Run Artisan commands directly via the command line (e.g., `php artisan route:list`). Use `php artisan list` to discover available commands and `php artisan [command] --help` to check parameters.
- Inspect routes with `php artisan route:list`. Filter with: `--method=GET`, `--name=users`, `--path=api`, `--except-vendor`, `--only-vendor`.
- Read configuration values using dot notation: `php artisan config:show app.name`, `php artisan config:show database.default`. Or read config files directly from the `config/` directory.
- To check environment variables, read the `.env` file directly.

## Tinker

- Execute PHP in app context for debugging and testing code. Do not create models without user approval, prefer tests with factories instead. Prefer existing Artisan commands over custom tinker code.
- Always use single quotes to prevent shell expansion: `php artisan tinker --execute 'Your::code();'`
  - Double quotes for PHP strings inside: `php artisan tinker --execute 'User::where("active", true)->count();'`

=== php rules ===

# PHP

- Always use curly braces for control structures, even for single-line bodies.
- Use PHP 8 constructor property promotion: `public function __construct(public GitHub $github) { }`. Do not leave empty zero-parameter `__construct()` methods unless the constructor is private.
- Use explicit return type declarations and type hints for all method parameters: `function isAccessible(User $user, ?string $path = null): bool`
- Use TitleCase for Enum keys: `FavoritePerson`, `BestLake`, `Monthly`.
- Prefer PHPDoc blocks over inline comments. Only add inline comments for exceptionally complex logic.
- Use array shape type definitions in PHPDoc blocks.

=== laravel/core rules ===

# Do Things the Laravel Way

- Use `php artisan make:` commands to create new files (i.e. migrations, controllers, models, etc.). You can list available Artisan commands using `php artisan list` and check their parameters with `php artisan [command] --help`.
- If you're creating a generic PHP class, use `php artisan make:class`.
- Pass `--no-interaction` to all Artisan commands to ensure they work without user input. You should also pass the correct `--options` to ensure correct behavior.

### Model Creation

- When creating new models, create useful factories and seeders for them too. Ask the user if they need any other things, using `php artisan make:model --help` to check the available options.

## APIs & Eloquent Resources

- For APIs, default to using Eloquent API Resources and API versioning unless existing API routes do not, then you should follow existing application convention.

## URL Generation

- When generating links to other pages, prefer named routes and the `route()` function.

## Testing

- When creating models for tests, use the factories for the models. Check if the factory has custom states that can be used before manually setting up the model.
- Faker: Use methods such as `$this->faker->word()` or `fake()->randomDigit()`. Follow existing conventions whether to use `$this->faker` or `fake()`.
- When creating tests, make use of `php artisan make:test [options] {name}` to create a feature test, and pass `--unit` to create a unit test. Most tests should be feature tests.

## Vite Error

- If you receive an "Illuminate\Foundation\ViteException: Unable to locate file in Vite manifest" error, you can run `npm run build` or ask the user to run `npm run dev` or `composer run dev`.

=== pint/core rules ===

# Laravel Pint Code Formatter

- If you have modified any PHP files, you must run `vendor/bin/pint --dirty --format agent` before finalizing changes to ensure your code matches the project's expected style.
- Do not run `vendor/bin/pint --test --format agent`, simply run `vendor/bin/pint --format agent` to fix any formatting issues.

=== phpunit/core rules ===

# PHPUnit

- This application uses PHPUnit for testing. All tests must be written as PHPUnit classes. Use `php artisan make:test --phpunit {name}` to create a new test.
- If you see a test using "Pest", convert it to PHPUnit.
- Every time a test has been updated, run that singular test.
- When the tests relating to your feature are passing, ask the user if they would like to also run the entire test suite to make sure everything is still passing.
- Tests should cover all happy paths, failure paths, and edge cases.
- You must not remove any tests or test files from the tests directory without approval. These are not temporary or helper files; these are core to the application.

## Running Tests

- Run the minimal number of tests, using an appropriate filter, before finalizing.
- To run all tests: `php artisan test --compact`.
- To run all tests in a file: `php artisan test --compact tests/Feature/ExampleTest.php`.
- To filter on a particular test name: `php artisan test --compact --filter=testName` (recommended after making a change to a related file).

</laravel-boost-guidelines>
