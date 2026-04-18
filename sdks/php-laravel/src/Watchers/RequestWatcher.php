<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Foundation\Http\Events\RequestHandled;

class RequestWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $app['events']->listen(RequestHandled::class, [$this, 'record']);
    }

    public function record(RequestHandled $event): void
    {
        $request = $event->request;
        $response = $event->response;

        $start = (float) ($request->server('REQUEST_TIME_FLOAT') ?? microtime(true));
        $durationMs = round((microtime(true) - $start) * 1000, 2);

        $status = method_exists($response, 'getStatusCode') ? $response->getStatusCode() : 200;
        $severity = match (true) {
            $status >= 500 => 'error',
            $status >= 400 => 'warn',
            default        => 'info',
        };

        $headers = $this->maskHeaders(collect($request->headers->all())->map(
            fn ($v) => is_array($v) && count($v) === 1 ? $v[0] : $v
        )->all());

        $data = [
            'method'      => $request->getMethod(),
            'uri'         => $request->getRequestUri(),
            'status'      => $status,
            'duration_ms' => $durationMs,
            'ip'          => (string) ($request->ip() ?? ''),
            'headers'     => $headers,
        ];

        $sizeLimit = (int) $this->option('size_limit', 65536);
        $body = $request->getContent();
        if ($body !== false && strlen((string) $body) <= $sizeLimit) {
            $input = $request->all();
            if ($input !== []) {
                $data['input'] = $this->maskFields($input);
            }
        }

        $this->push([
            'kind'     => 'http_exchange',
            'severity' => $severity,
            'channel'  => 'laravel.request',
            'data'     => $data,
        ]);
    }
}
