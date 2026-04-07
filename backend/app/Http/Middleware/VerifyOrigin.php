<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * CSRF defense for session-authenticated routes.
 *
 * Every browser request originating from our marketing frontend carries an
 * `Origin` header that matches `config('daemon8.site_url')`. A cross-site
 * request forged by a malicious page will either omit `Origin` entirely or
 * set it to the attacker's origin; either way we reject it.
 *
 * Fallback: some legitimate requests (older browsers, direct form POSTs,
 * same-origin navigations) omit `Origin` but include `Referer`. We accept
 * a `Referer` that starts with the trusted site URL.
 *
 * Only enforced on mutating verbs (POST/PUT/PATCH/DELETE). GET/HEAD/OPTIONS
 * are allowed through so safe requests and CORS preflight keep working.
 *
 * This middleware is NOT applied to the daemon `/validate` endpoint (which
 * has its own license-key-based auth) or the Stripe webhook (which is
 * authenticated by signature verification).
 */
class VerifyOrigin
{
    private const MUTATING_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

    public function handle(Request $request, Closure $next): Response
    {
        if (! in_array($request->method(), self::MUTATING_METHODS, true)) {
            return $next($request);
        }

        $expected = rtrim((string) config('daemon8.site_url'), '/');
        if ($expected === '') {
            // Misconfiguration: fail closed rather than skip the check.
            abort(500, 'site_url not configured');
        }

        $origin = $request->header('Origin');
        if (is_string($origin) && $origin !== '') {
            if (rtrim($origin, '/') === $expected) {
                return $next($request);
            }

            return $this->reject();
        }

        // No Origin header -- fall back to Referer. A matching Referer is
        // strong evidence the request came from our own pages.
        $referer = $request->header('Referer');
        if (is_string($referer) && str_starts_with($referer, $expected.'/')) {
            return $next($request);
        }

        // Exact match (no trailing path) is also acceptable.
        if (is_string($referer) && rtrim($referer, '/') === $expected) {
            return $next($request);
        }

        return $this->reject();
    }

    private function reject(): Response
    {
        return response()->json(
            ['error' => 'cross-origin request rejected'],
            403,
        );
    }
}
