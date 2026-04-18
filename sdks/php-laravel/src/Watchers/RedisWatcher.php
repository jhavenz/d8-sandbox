<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Redis\Events\CommandExecuted;

class RedisWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $app['events']->listen(CommandExecuted::class, [$this, 'record']);

        if (method_exists($app->make('redis'), 'enableEvents')) {
            try {
                $app->make('redis')->enableEvents();
            } catch (\Throwable) {
                // Some Redis client variants don't expose enableEvents -- ignore.
            }
        }
    }

    public function record(CommandExecuted $event): void
    {
        $duration = (float) $event->time;
        $severity = $duration >= 100 ? 'warn' : 'debug';

        $this->push([
            'kind'     => 'custom',
            'severity' => $severity,
            'channel'  => 'laravel.redis',
            'data'     => [
                'connection'  => (string) $event->connectionName,
                'command'     => $event->command,
                'duration_ms' => $duration,
            ],
        ]);
    }
}
