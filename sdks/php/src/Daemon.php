<?php

declare(strict_types=1);

namespace DaemonAI;

class Daemon
{
    private static ?string $url = null;
    private static ?string $baseUrl = null;
    private static ?string $udpHost = null;
    private static ?int $udpPort = null;

    private static function url(): string
    {
        return self::$url ??= getenv('DAEMONAI_URL') ?: 'http://127.0.0.1:9077/ingest';
    }

    private static function baseUrl(): string
    {
        if (self::$baseUrl !== null) {
            return self::$baseUrl;
        }

        $base = getenv('DAEMONAI_BASE_URL');
        if ($base !== false && $base !== '') {
            return self::$baseUrl = rtrim($base, '/');
        }

        $ingestUrl = self::url();
        $pos = strrpos($ingestUrl, '/ingest');
        return self::$baseUrl = $pos !== false
            ? substr($ingestUrl, 0, $pos)
            : 'http://127.0.0.1:9077';
    }

    /** @return array{string, int} */
    private static function udpTarget(): array
    {
        if (self::$udpHost !== null) {
            return [self::$udpHost, self::$udpPort];
        }

        $udpUrl = getenv('DAEMONAI_UDP_URL') ?: '127.0.0.1:9078';
        $parts = explode(':', $udpUrl);
        self::$udpHost = $parts[0];
        self::$udpPort = (int) ($parts[1] ?? 9078);

        return [self::$udpHost, self::$udpPort];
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

    private static function get(string $url): ?string
    {
        if (function_exists('curl_init')) {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 5,
                CURLOPT_CONNECTTIMEOUT => 2,
            ]);
            $result = curl_exec($ch);
            if ($result === false) {
                self::debugError(curl_error($ch));
                curl_close($ch);
                return null;
            }
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            if ($httpCode >= 400) {
                self::debugError("HTTP {$httpCode} from {$url}");
                return null;
            }
            return $result;
        }

        $result = @file_get_contents($url, false, stream_context_create([
            'http' => [
                'method' => 'GET',
                'timeout' => 5,
            ],
        ]));

        if ($result === false) {
            self::debugError('file_get_contents GET request failed');
            return null;
        }

        return $result;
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

    /**
     * @param list<string>|null $kinds     Filter by observation kind (log, query, exception, custom, etc.)
     * @param list<string>|null $origins   Filter by origin pattern (app:name, browser, browser:tab_id)
     * @return array{observations: list<array>, checkpoint: int, summary: array}
     */
    public static function observe(
        ?array $kinds = null,
        ?string $severityMin = null,
        ?array $origins = null,
        ?string $textMatch = null,
        ?int $since = null,
        ?int $limit = null,
    ): array {
        $params = [];
        if ($kinds !== null) {
            $params['kinds'] = implode(',', $kinds);
        }
        if ($severityMin !== null) {
            $params['severity_min'] = $severityMin;
        }
        if ($origins !== null) {
            $params['origins'] = implode(',', $origins);
        }
        if ($textMatch !== null) {
            $params['text_match'] = $textMatch;
        }
        if ($since !== null) {
            $params['since'] = $since;
        }
        if ($limit !== null) {
            $params['limit'] = $limit;
        }

        $url = self::baseUrl() . '/api/observe';
        if ($params !== []) {
            $url .= '?' . http_build_query($params);
        }

        $body = self::get($url);
        if ($body === null) {
            return ['observations' => [], 'checkpoint' => 0, 'summary' => []];
        }

        try {
            return json_decode($body, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException $e) {
            self::debugError('observe JSON decode failed: ' . $e->getMessage());
            return ['observations' => [], 'checkpoint' => 0, 'summary' => []];
        }
    }

    public static function sendUdp(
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
        if (isset($frame['function']) && $frame['function'] !== 'daemonai_send_udp') {
            $body['function'] = $frame['function'];
        }

        try {
            $json = json_encode($body, JSON_THROW_ON_ERROR);
        } catch (\JsonException $e) {
            self::debugError($e->getMessage());
            return;
        }

        [$host, $port] = self::udpTarget();

        $sock = @socket_create(AF_INET, SOCK_DGRAM, SOL_UDP);
        if ($sock === false) {
            self::debugError('socket_create failed');
            return;
        }

        @socket_sendto($sock, $json, strlen($json), 0, $host, $port);
        socket_close($sock);
    }
}
