<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Cache\Events\CacheHit;
use Illuminate\Cache\Events\CacheMissed;
use Illuminate\Cache\Events\KeyForgotten;
use Illuminate\Cache\Events\KeyWritten;
use Illuminate\Contracts\Foundation\Application;

class CacheWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $events = $app['events'];
        $events->listen(CacheHit::class, fn (CacheHit $e) => $this->emit('hit', $e));
        $events->listen(CacheMissed::class, fn (CacheMissed $e) => $this->emit('missed', $e));
        $events->listen(KeyWritten::class, fn (KeyWritten $e) => $this->emit('written', $e));
        $events->listen(KeyForgotten::class, fn (KeyForgotten $e) => $this->emit('forgotten', $e));
    }

    private function emit(string $eventName, object $event): void
    {
        $this->push([
            'kind'     => 'custom',
            'severity' => 'debug',
            'channel'  => 'laravel.cache',
            'data'     => [
                'event' => $eventName,
                'key'   => $event->key ?? null,
                'tags'  => property_exists($event, 'tags') ? $event->tags : [],
                'value' => '[omitted]',
            ],
        ]);
    }
}
