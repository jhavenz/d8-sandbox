<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Http\Client\Events\ConnectionFailed;
use Illuminate\Http\Client\Events\RequestSending;
use Illuminate\Http\Client\Events\ResponseReceived;

class HttpClientWatcher extends Watcher
{
    private array $startTimes = [];

    public function register(Application $app): void
    {
        $events = $app['events'];
        $events->listen(RequestSending::class, [$this, 'recordSending']);
        $events->listen(ResponseReceived::class, [$this, 'recordReceived']);
        $events->listen(ConnectionFailed::class, [$this, 'recordFailed']);
    }

    public function recordSending(RequestSending $event): void
    {
        $url = (string) $event->request->url();
        $this->startTimes[$url] = microtime(true);

        $this->push([
            'kind'     => 'http_exchange',
            'severity' => 'debug',
            'channel'  => 'laravel.http',
            'data'     => [
                'url'     => $url,
                'method'  => $event->request->method(),
                'headers' => $this->maskHeaders($event->request->headers()),
                'phase'   => 'sending',
            ],
        ]);
    }

    public function recordReceived(ResponseReceived $event): void
    {
        $url = (string) $event->request->url();
        $start = $this->startTimes[$url] ?? microtime(true);
        unset($this->startTimes[$url]);

        $status = $event->response->status();
        $severity = match (true) {
            $status >= 500 => 'error',
            $status >= 400 => 'warn',
            default        => 'debug',
        };

        $this->push([
            'kind'     => 'http_exchange',
            'severity' => $severity,
            'channel'  => 'laravel.http',
            'data'     => [
                'url'         => $url,
                'method'      => $event->request->method(),
                'status'      => $status,
                'duration_ms' => round((microtime(true) - $start) * 1000, 2),
                'phase'       => 'received',
            ],
        ]);
    }

    public function recordFailed(ConnectionFailed $event): void
    {
        $url = (string) $event->request->url();
        unset($this->startTimes[$url]);

        $this->push([
            'kind'     => 'http_exchange',
            'severity' => 'error',
            'channel'  => 'laravel.http',
            'data'     => [
                'url'    => $url,
                'method' => $event->request->method(),
                'error'  => 'connection_failed',
                'phase'  => 'failed',
            ],
        ]);
    }
}
