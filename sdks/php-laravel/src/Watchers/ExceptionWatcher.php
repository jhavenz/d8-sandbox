<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Debug\ExceptionHandler;
use Illuminate\Contracts\Foundation\Application;

class ExceptionWatcher extends Watcher
{
    public function register(Application $app): void
    {
        // The exception handler isn't bound until after providers boot. Defer
        // hook installation until the framework signals it's ready.
        $app->booted(function () use ($app) {
            try {
                $handler = $app->make(ExceptionHandler::class);
            } catch (\Throwable) {
                return;
            }

            if (! method_exists($handler, 'reportable')) {
                return;
            }

            $handler->reportable(function (\Throwable $e) {
                $this->record($e);
                return true;
            });
        });
    }

    public function record(\Throwable $e): void
    {
        $this->push([
            'kind'     => 'exception',
            'severity' => 'error',
            'channel'  => 'laravel.exception',
            'data'     => [
                'class'   => $e::class,
                'message' => $e->getMessage(),
                'file'    => $e->getFile(),
                'line'    => $e->getLine(),
                'trace'   => $e->getTraceAsString(),
            ],
        ]);

        // Exceptions can terminate the request before middleware terminate()
        // fires, so flush eagerly to make sure this observation gets out.
        $this->flush();
    }
}
