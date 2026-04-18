<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Database\Events\TransactionBeginning;
use Illuminate\Database\Events\TransactionCommitted;
use Illuminate\Database\Events\TransactionRolledBack;

class TransactionWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $events = $app['events'];
        $events->listen(TransactionBeginning::class, [$this, 'recordBegun']);
        $events->listen(TransactionCommitted::class, [$this, 'recordCommitted']);
        $events->listen(TransactionRolledBack::class, [$this, 'recordRolledBack']);
    }

    public function recordBegun(TransactionBeginning $event): void
    {
        $this->emit($event->connectionName, 'begun', 'debug');
    }

    public function recordCommitted(TransactionCommitted $event): void
    {
        $this->emit($event->connectionName, 'committed', 'debug');
    }

    public function recordRolledBack(TransactionRolledBack $event): void
    {
        $this->emit($event->connectionName, 'rolled_back', 'warn');
    }

    private function emit(string $connection, string $eventName, string $severity): void
    {
        $this->push([
            'kind'     => 'custom',
            'severity' => $severity,
            'channel'  => 'laravel.transaction',
            'data'     => ['connection' => $connection, 'event' => $eventName],
        ]);
    }
}
