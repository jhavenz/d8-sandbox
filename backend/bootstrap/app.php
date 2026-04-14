<?php

use App\Http\Middleware\ValidateCors;
use App\Http\Middleware\VerifyOrigin;
use Illuminate\Auth\Middleware\EnsureEmailIsVerified;
use Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Auth\AuthenticationException;
use Symfony\Component\HttpKernel\Exception\HttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Trust all proxies. In production the Laravel port (8977) is only
        // reachable from Caddy on localhost, so there's no threat surface
        // for X-Forwarded-* spoofing. This fixes $request->ip() returning
        // 127.0.0.1 behind the reverse proxy, which would otherwise break
        // the per-IP throttle on /api/validate.
        $middleware->trustProxies(at: '*', headers: Request::HEADER_X_FORWARDED_FOR
            | Request::HEADER_X_FORWARDED_HOST
            | Request::HEADER_X_FORWARDED_PORT
            | Request::HEADER_X_FORWARDED_PROTO);

        $middleware->api(prepend: [
            EncryptCookies::class,
            AddQueuedCookiesToResponse::class,
            StartSession::class,
        ]);
        $middleware->alias([
            'validate.cors' => ValidateCors::class,
            'verified' => EnsureEmailIsVerified::class,
            'origin' => VerifyOrigin::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // All API routes are stateless from the browser's perspective. Never
        // redirect to route('login') — return 401 JSON instead.
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        });

        $exceptions->render(function (HttpException $e, $request) {
            if ($request->expectsJson()) {
                return response()->json(
                    ['error' => $e->getMessage() ?: 'An error occurred.'],
                    $e->getStatusCode(),
                );
            }
        });
    })->create();
