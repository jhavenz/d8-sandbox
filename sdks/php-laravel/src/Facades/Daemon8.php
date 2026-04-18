<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Facades;

use Daemon8\Laravel\Client;
use Illuminate\Support\Facades\Facade;

/**
 * @method static void log(string $message, string $severity = 'info')
 * @method static void warn(string $message)
 * @method static void error(string $message)
 * @method static void query(string $sql, float $durationMs, ?string $app = null)
 * @method static void exception(\Throwable $e, ?string $app = null)
 * @method static array observe(?array $kinds = null, ?string $severityMin = null, ?array $origins = null, ?string $textMatch = null, ?int $since = null, ?int $limit = null)
 * @method static void send(array $observation)
 * @method static void sendBatch(array $batch)
 */
class Daemon8 extends Facade
{
    protected static function getFacadeAccessor(): string
    {
        return Client::class;
    }
}
