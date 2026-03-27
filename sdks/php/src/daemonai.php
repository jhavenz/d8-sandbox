<?php

declare(strict_types=1);

define('DAEMONAI_URL', getenv('DAEMONAI_URL') ?: 'http://127.0.0.1:9077/ingest');

function daemonai(mixed $data, string $severity = 'debug', ?string $kind = null, ?string $app = null): void
{
    $trace = debug_backtrace(DEBUG_BACKTRACE_IGNORE_ARGS, 1)[0] ?? [];

    $body = [
        'data' => is_string($data) ? ['message' => $data] : $data,
        'severity' => $severity,
        'app' => $app ?? 'php',
    ];

    if ($kind !== null) {
        $body['kind'] = $kind;
    }
    if (isset($trace['file'])) {
        $body['file'] = $trace['file'];
    }
    if (isset($trace['line'])) {
        $body['line'] = $trace['line'];
    }
    if (isset($trace['function']) && $trace['function'] !== 'daemonai') {
        $body['function'] = $trace['function'];
    }

    @file_get_contents(DAEMONAI_URL, false, stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/json\r\n",
            'content' => json_encode($body, JSON_THROW_ON_ERROR),
            'timeout' => 2,
        ],
    ]));
}

function daemonai_log(string $message, string $severity = 'info'): void
{
    daemonai(['message' => $message], $severity);
}

function daemonai_query(string $sql, float $durationMs, ?string $app = null): void
{
    daemonai(['sql' => $sql, 'duration_ms' => $durationMs], 'debug', 'query', $app);
}

function daemonai_exception(\Throwable $e, ?string $app = null): void
{
    daemonai([
        'message' => $e->getMessage(),
        'trace' => $e->getTraceAsString(),
    ], 'error', 'exception', $app);
}
