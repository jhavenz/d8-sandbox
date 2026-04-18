<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Middleware;

use Closure;
use Daemon8\Laravel\Buffer;
use Illuminate\Http\Request;

class FlushObservations
{
    public function handle(Request $request, Closure $next)
    {
        return $next($request);
    }

    public function terminate(Request $request, $response): void
    {
        try {
            app(Buffer::class)->flush();
        } catch (\Throwable) {
            // Never crash the host
        }
    }
}
