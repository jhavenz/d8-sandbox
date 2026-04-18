<?php

declare(strict_types=1);

namespace Daemon8\Laravel;

use Illuminate\Foundation\Http\Events\RequestHandled;
use Illuminate\Support\ServiceProvider;

class Daemon8ServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__ . '/../config/daemon8.php', 'daemon8');
        $this->app->singleton(Client::class);
        $this->app->singleton(Buffer::class, fn ($app) => new Buffer($app->make(Client::class)));
    }

    public function boot(): void
    {
        if ($this->app->runningInConsole()) {
            $this->publishes([
                __DIR__ . '/../config/daemon8.php' => config_path('daemon8.php'),
            ], 'daemon8-config');
        }

        if (! config('daemon8.enabled', true)) {
            return;
        }

        foreach ((array) config('daemon8.watchers', []) as $watcherClass => $options) {
            $opts = is_array($options) ? $options : ['enabled' => (bool) $options];
            if (! ($opts['enabled'] ?? true)) {
                continue;
            }
            if (! class_exists($watcherClass)) {
                continue;
            }
            $watcher = new $watcherClass($opts);
            if ($watcher instanceof Watchers\Watcher) {
                $watcher->register($this->app);
            }
        }

        $router = $this->app['router'] ?? null;
        if ($router !== null && method_exists($router, 'pushMiddlewareToGroup')) {
            $router->pushMiddlewareToGroup('web', Middleware\FlushObservations::class);
            $router->pushMiddlewareToGroup('api', Middleware\FlushObservations::class);
        }

        // Octane: clear the request-scoped buffer before each request begins so
        // observations from a prior request never leak into the next one.
        if (class_exists(\Laravel\Octane\Octane::class)) {
            $this->app['events']->listen(RequestHandled::class, function () {
                app(Buffer::class)->clear();
            });
        }
    }
}
