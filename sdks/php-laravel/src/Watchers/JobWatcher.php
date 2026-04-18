<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Queue\Events\JobExceptionOccurred;
use Illuminate\Queue\Events\JobFailed;
use Illuminate\Queue\Events\JobProcessed;
use Illuminate\Queue\Events\JobProcessing;
use Illuminate\Queue\Events\JobQueued;

class JobWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $events = $app['events'];
        $events->listen(JobQueued::class, [$this, 'recordQueued']);
        $events->listen(JobProcessing::class, [$this, 'recordProcessing']);
        $events->listen(JobProcessed::class, [$this, 'recordProcessed']);
        $events->listen(JobFailed::class, [$this, 'recordFailed']);
        $events->listen(JobExceptionOccurred::class, [$this, 'recordExceptionOccurred']);
    }

    public function recordQueued(JobQueued $event): void
    {
        $this->emit('debug', [
            'event'      => 'queued',
            'connection' => $event->connectionName,
            'queue'      => (string) ($event->queue ?? 'default'),
            'job_name'   => is_object($event->job) ? $event->job::class : (string) $event->job,
            'uuid'       => method_exists($event, 'payload') ? ($event->payload()['uuid'] ?? null) : null,
        ]);
    }

    public function recordProcessing(JobProcessing $event): void
    {
        $this->emit('debug', $this->jobData($event, 'processing'));
    }

    public function recordProcessed(JobProcessed $event): void
    {
        $this->emit('info', $this->jobData($event, 'processed'));
    }

    public function recordFailed(JobFailed $event): void
    {
        $data = $this->jobData($event, 'failed');
        $data['exception'] = $event->exception->getMessage();
        $this->emit('error', $data);
    }

    public function recordExceptionOccurred(JobExceptionOccurred $event): void
    {
        $data = $this->jobData($event, 'exception');
        $data['exception'] = $event->exception->getMessage();
        $this->emit('warn', $data);
    }

    private function jobData(object $event, string $eventName): array
    {
        $job = $event->job ?? null;
        return [
            'event'      => $eventName,
            'connection' => $event->connectionName ?? null,
            'queue'      => $job !== null && method_exists($job, 'getQueue') ? $job->getQueue() : null,
            'job_name'   => $job !== null && method_exists($job, 'resolveName') ? $job->resolveName() : null,
            'uuid'       => $job !== null && method_exists($job, 'uuid') ? $job->uuid() : null,
        ];
    }

    private function emit(string $severity, array $data): void
    {
        $this->push([
            'kind'     => 'custom',
            'severity' => $severity,
            'channel'  => 'laravel.job',
            'data'     => $data,
        ]);
    }
}
