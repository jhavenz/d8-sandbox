<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Database\Eloquent\Model;

class ModelWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $events = $app['events'];
        $modelEvents = (array) $this->option('events', ['created', 'updated', 'deleted']);

        foreach ($modelEvents as $modelEvent) {
            $events->listen("eloquent.{$modelEvent}: *", function (string $eventName, array $payload) use ($modelEvent) {
                $model = $payload[0] ?? null;
                if (! $model instanceof Model) {
                    return;
                }
                $this->push([
                    'kind'     => 'custom',
                    'severity' => 'debug',
                    'channel'  => 'laravel.model',
                    'data'     => [
                        'event'       => $modelEvent,
                        'model_class' => $model::class,
                        'model_id'    => $model->getKey(),
                    ],
                ]);
            });
        }
    }
}
