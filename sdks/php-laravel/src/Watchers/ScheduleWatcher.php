<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Console\Events\ScheduledTaskFailed;
use Illuminate\Console\Events\ScheduledTaskFinished;
use Illuminate\Console\Events\ScheduledTaskSkipped;
use Illuminate\Console\Events\ScheduledTaskStarting;
use Illuminate\Contracts\Foundation\Application;

class ScheduleWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $events = $app['events'];
        $events->listen(ScheduledTaskStarting::class, fn ($e) => $this->emit($e, 'starting', 'debug'));
        $events->listen(ScheduledTaskFinished::class, fn ($e) => $this->emit($e, 'finished', 'info'));
        $events->listen(ScheduledTaskFailed::class, fn ($e) => $this->emit($e, 'failed', 'error'));
        $events->listen(ScheduledTaskSkipped::class, fn ($e) => $this->emit($e, 'skipped', 'debug'));
    }

    private function emit(object $event, string $eventName, string $severity): void
    {
        $task = $event->task ?? null;
        $data = [
            'event'    => $eventName,
            'task'     => is_object($task) && method_exists($task, 'getSummaryForDisplay') ? $task->getSummaryForDisplay() : null,
        ];

        if (property_exists($event, 'runtime')) {
            $data['runtime_sec'] = $event->runtime;
        }
        if ($eventName === 'failed' && property_exists($event, 'exception') && $event->exception instanceof \Throwable) {
            $data['exception'] = $event->exception->getMessage();
        }

        $this->push([
            'kind'     => 'custom',
            'severity' => $severity,
            'channel'  => 'laravel.schedule',
            'data'     => $data,
        ]);
    }
}
