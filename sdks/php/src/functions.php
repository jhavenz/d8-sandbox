<?php

declare(strict_types=1);

use DaemonAI\Daemon;

function daemonai(mixed $data, string $severity = 'debug', ?string $kind = null, ?string $channel = null, ?string $app = null): void
{
    Daemon::send($data, $severity, $kind, $channel, $app);
}

function daemonai_log(string $message, string $severity = 'info'): void
{
    Daemon::log($message, $severity);
}

function daemonai_warn(string $message): void
{
    Daemon::warn($message);
}

function daemonai_error(string $message): void
{
    Daemon::error($message);
}

function daemonai_query(string $sql, float $durationMs, ?string $app = null): void
{
    Daemon::query($sql, $durationMs, $app);
}

function daemonai_exception(\Throwable $e, ?string $app = null): void
{
    Daemon::exception($e, $app);
}

/**
 * @param list<string>|null $kinds
 * @param list<string>|null $origins
 * @return array{observations: list<array>, checkpoint: int, summary: array}
 */
function daemonai_observe(
    ?array $kinds = null,
    ?string $severityMin = null,
    ?array $origins = null,
    ?string $textMatch = null,
    ?int $since = null,
    ?int $limit = null,
): array {
    return Daemon::observe($kinds, $severityMin, $origins, $textMatch, $since, $limit);
}

function daemonai_send_udp(
    mixed $data,
    string $severity = 'debug',
    ?string $kind = null,
    ?string $channel = null,
    ?string $app = null,
): void {
    Daemon::sendUdp($data, $severity, $kind, $channel, $app);
}
