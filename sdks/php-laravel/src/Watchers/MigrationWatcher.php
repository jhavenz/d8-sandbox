<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Database\Events\MigrationEnded;
use Illuminate\Database\Events\MigrationStarted;

class MigrationWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $events = $app['events'];
        $events->listen(MigrationStarted::class, fn (MigrationStarted $e) => $this->emit($e, 'started'));
        $events->listen(MigrationEnded::class, fn (MigrationEnded $e) => $this->emit($e, 'ended'));
    }

    private function emit(object $event, string $phase): void
    {
        $migration = $event->migration ?? null;
        $this->push([
            'kind'     => 'custom',
            'severity' => 'info',
            'channel'  => 'laravel.migration',
            'data'     => [
                'event'     => $phase,
                'migration' => is_object($migration) ? $migration::class : (string) $migration,
                'method'    => $event->method ?? null,
            ],
        ]);
    }
}
