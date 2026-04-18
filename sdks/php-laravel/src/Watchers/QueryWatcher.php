<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Daemon8\Laravel\Support\SqlFormatter;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Database\Events\QueryExecuted;

class QueryWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $app['events']->listen(QueryExecuted::class, [$this, 'record']);
    }

    public function record(QueryExecuted $event): void
    {
        $duration = (float) $event->time;
        $slow = (int) $this->option('slow', 100);
        $all = (bool) $this->option('all', false);

        if (! $all && $duration < $slow) {
            return;
        }

        $severity = $duration >= 500 ? 'warn' : 'debug';

        $this->push([
            'kind'     => 'query',
            'severity' => $severity,
            'channel'  => 'laravel.query',
            'data'     => [
                'sql'         => SqlFormatter::format($event->sql, (array) $event->bindings),
                'bindings'    => (array) $event->bindings,
                'duration_ms' => $duration,
                'connection'  => (string) $event->connectionName,
            ],
        ]);
    }
}
