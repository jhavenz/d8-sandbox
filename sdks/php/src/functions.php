<?php

declare(strict_types=1);

use Daemon8\Daemon8;

function daemon8(mixed $data, string $severity = 'debug', ?string $kind = null, ?string $channel = null, ?string $app = null): void
{
    Daemon8::send($data, $severity, $kind, $channel, $app);
}

function daemon8_log(string $message, string $severity = 'info'): void
{
    Daemon8::log($message, $severity);
}

function daemon8_warn(string $message): void
{
    Daemon8::warn($message);
}

function daemon8_error(string $message): void
{
    Daemon8::error($message);
}

function daemon8_query(string $sql, float $durationMs, ?string $app = null): void
{
    Daemon8::query($sql, $durationMs, $app);
}

function daemon8_exception(\Throwable $e, ?string $app = null): void
{
    Daemon8::exception($e, $app);
}

/**
 * @param list<string>|null $kinds
 * @param list<string>|null $origins
 * @return array{observations: list<array>, checkpoint: int, summary: array}
 */
function daemon8_observe(
    ?array $kinds = null,
    ?string $severityMin = null,
    ?array $origins = null,
    ?string $textMatch = null,
    ?int $since = null,
    ?int $limit = null,
): array {
    return Daemon8::observe($kinds, $severityMin, $origins, $textMatch, $since, $limit);
}

function daemon8_send_udp(
    mixed $data,
    string $severity = 'debug',
    ?string $kind = null,
    ?string $channel = null,
    ?string $app = null,
): void {
    Daemon8::sendUdp($data, $severity, $kind, $channel, $app);
}
