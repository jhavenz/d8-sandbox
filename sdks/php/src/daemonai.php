<?php

declare(strict_types=1);

namespace DaemonAI;

class Daemon
{
    private static ?string $url = null;

    private static function url(): string
    {
        return self::$url ??= getenv('DAEMONAI_URL') ?: 'http://127.0.0.1:9077/ingest';
    }

    private static function debugError(string $message): void
    {
        if (getenv('DAEMONAI_DEBUG')) {
            fwrite(STDERR, "[daemonai] $message\n");
        }
    }

    private static function post(string $json): void
    {
        if (function_exists('curl_init')) {
            $ch = curl_init(self::url());
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => $json,
                CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 2,
                CURLOPT_CONNECTTIMEOUT => 1,
            ]);
            $result = curl_exec($ch);
            if ($result === false) {
                self::debugError(curl_error($ch));
            }
            curl_close($ch);
            return;
        }

        $result = @file_get_contents(self::url(), false, stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' => "Content-Type: application/json\r\n",
                'content' => $json,
                'timeout' => 2,
            ],
        ]));

        if ($result === false) {
            self::debugError('file_get_contents request failed');
        }
    }

    public static function send(
        mixed $data,
        string $severity = 'debug',
        ?string $kind = null,
        ?string $channel = null,
        ?string $app = null,
    ): void {
        $trace = debug_backtrace(DEBUG_BACKTRACE_IGNORE_ARGS, 2);
        $frame = $trace[1] ?? $trace[0] ?? [];

        $body = [
            'data' => is_string($data) ? ['message' => $data] : $data,
            'severity' => $severity,
            'app' => $app ?? 'php',
        ];

        if ($kind !== null) {
            $body['kind'] = $kind;
        }
        if ($channel !== null) {
            $body['channel'] = $channel;
        }
        if (isset($frame['file'])) {
            $body['file'] = $frame['file'];
        }
        if (isset($frame['line'])) {
            $body['line'] = $frame['line'];
        }
        if (isset($frame['function']) && $frame['function'] !== 'daemonai') {
            $body['function'] = $frame['function'];
        }

        try {
            self::post(json_encode($body, JSON_THROW_ON_ERROR));
        } catch (\Throwable $e) {
            self::debugError($e->getMessage());
        }
    }

    public static function log(string $message, string $severity = 'info'): void
    {
        self::send(['message' => $message], $severity);
    }

    public static function warn(string $message): void
    {
        self::send(['message' => $message], 'warn');
    }

    public static function error(string $message): void
    {
        self::send(['message' => $message], 'error');
    }

    public static function query(string $sql, float $durationMs, ?string $app = null): void
    {
        self::send(['sql' => $sql, 'duration_ms' => $durationMs], 'debug', 'query', null, $app);
    }

    public static function exception(\Throwable $e, ?string $app = null): void
    {
        self::send([
            'message' => $e->getMessage(),
            'trace' => $e->getTraceAsString(),
        ], 'error', 'exception', null, $app);
    }
}
