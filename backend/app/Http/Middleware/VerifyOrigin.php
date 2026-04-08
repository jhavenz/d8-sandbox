<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// CSRF defense: mutating requests must carry an Origin (or Referer fallback)
// matching daemon8.site_url. Not applied to /validate (license-key auth) or
// the Stripe webhook (signature auth).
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
            abort(500, 'site_url not configured');
        }

        $origin = $request->header('Origin');
        if (is_string($origin) && $origin !== '') {
            if (rtrim($origin, '/') === $expected) {
                return $next($request);
            }

            return $this->reject();
        }

        $referer = $request->header('Referer');
        if (is_string($referer) && str_starts_with($referer, $expected.'/')) {
            return $next($request);
        }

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
