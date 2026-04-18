<?php

declare(strict_types=1);

namespace Daemon8\Laravel;

use Daemon8\Daemon8;

class Client
{
    public function send(array $observation): void
    {
        $this->sendBatch([$observation]);
    }

    public function sendBatch(array $batch): void
    {
        if ($batch === []) {
            return;
        }

        try {
            match ($this->mode()) {
                'fsockopen' => $this->sendFsockopen($batch),
                'sync'      => $this->sendSync($batch),
                default     => $this->sendCurlMulti($batch),
            };
        } catch (\Throwable $e) {
            $this->debug($e->getMessage());
        }
    }

    public function log(string $message, string $severity = 'info'): void
    {
        Daemon8::log($message, $severity);
    }

    public function warn(string $message): void
    {
        Daemon8::warn($message);
    }

    public function error(string $message): void
    {
        Daemon8::error($message);
    }

    public function query(string $sql, float $durationMs, ?string $app = null): void
    {
        Daemon8::query($sql, $durationMs, $app);
    }

    public function exception(\Throwable $e, ?string $app = null): void
    {
        Daemon8::exception($e, $app);
    }

    public function observe(
        ?array $kinds = null,
        ?string $severityMin = null,
        ?array $origins = null,
        ?string $textMatch = null,
        ?int $since = null,
        ?int $limit = null,
    ): array {
        return Daemon8::observe($kinds, $severityMin, $origins, $textMatch, $since, $limit);
    }

    private function mode(): string
    {
        return (string) config('daemon8.transport.mode', 'curl_multi');
    }

    private function url(): string
    {
        return (string) config('daemon8.url', 'http://localhost:9077/ingest');
    }

    private function timeoutMs(): int
    {
        return (int) config('daemon8.transport.timeout_ms', 50);
    }

    private function sendCurlMulti(array $batch): void
    {
        if (! function_exists('curl_multi_init')) {
            $this->sendFsockopen($batch);
            return;
        }

        $multi = curl_multi_init();
        $handles = [];
        $url = $this->url();
        $timeoutMs = $this->timeoutMs();

        foreach ($batch as $observation) {
            try {
                $json = json_encode($observation, JSON_THROW_ON_ERROR);
            } catch (\JsonException $e) {
                $this->debug('json_encode failed: ' . $e->getMessage());
                continue;
            }

            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => $json,
                CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Content-Length: ' . strlen($json)],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT_MS => $timeoutMs,
                CURLOPT_CONNECTTIMEOUT_MS => $timeoutMs,
                CURLOPT_NOSIGNAL => 1,
            ]);
            curl_multi_add_handle($multi, $ch);
            $handles[] = $ch;
        }

        // Fire-and-forget: kick off transfers without waiting for completion
        $running = null;
        do {
            curl_multi_exec($multi, $running);
        } while ($running > 0 && curl_multi_select($multi, 0.001) !== -1 && false);

        foreach ($handles as $ch) {
            curl_multi_remove_handle($multi, $ch);
            curl_close($ch);
        }
        curl_multi_close($multi);
    }

    private function sendFsockopen(array $batch): void
    {
        $url = $this->url();
        $parts = parse_url($url);
        if ($parts === false || ! isset($parts['host'])) {
            $this->debug('invalid url: ' . $url);
            return;
        }
        $host = $parts['host'];
        $port = $parts['port'] ?? (($parts['scheme'] ?? 'http') === 'https' ? 443 : 80);
        $path = ($parts['path'] ?? '/') . (isset($parts['query']) ? '?' . $parts['query'] : '');
        $timeoutSec = max(1, (int) ceil($this->timeoutMs() / 1000));

        foreach ($batch as $observation) {
            try {
                $json = json_encode($observation, JSON_THROW_ON_ERROR);
            } catch (\JsonException $e) {
                $this->debug('json_encode failed: ' . $e->getMessage());
                continue;
            }

            $errno = 0;
            $errstr = '';
            $sock = @fsockopen($host, (int) $port, $errno, $errstr, $timeoutSec);
            if ($sock === false) {
                $this->debug("fsockopen failed: {$errstr} (url={$url})");
                continue;
            }
            stream_set_timeout($sock, 0, $this->timeoutMs() * 1000);
            $req = "POST {$path} HTTP/1.1\r\n"
                . "Host: {$host}\r\n"
                . "Content-Type: application/json\r\n"
                . "Content-Length: " . strlen($json) . "\r\n"
                . "Connection: close\r\n"
                . "\r\n"
                . $json;
            @fwrite($sock, $req);
            @fclose($sock);
        }
    }

    private function sendSync(array $batch): void
    {
        foreach ($batch as $observation) {
            $data = $observation['data'] ?? [];
            $severity = $observation['severity'] ?? 'debug';
            $kind = $observation['kind'] ?? null;
            $channel = $observation['channel'] ?? null;
            $app = $observation['app'] ?? null;

            try {
                Daemon8::send($data, $severity, $kind, $channel, $app);
            } catch (\Throwable $e) {
                $this->debug('sync send failed: ' . $e->getMessage() . ' (url=' . $this->url() . ')');
            }
        }
    }

    private function debug(string $message): void
    {
        if (config('daemon8.debug', false)) {
            fwrite(STDERR, "[daemon8/laravel] {$message}\n");
        }
    }
}
