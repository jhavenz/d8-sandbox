<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Support;

class SqlFormatter
{
    public static function format(string $sql, array $bindings): string
    {
        if ($bindings === []) {
            return $sql;
        }

        $formatted = array_map([self::class, 'formatBinding'], $bindings);
        $i = 0;
        return preg_replace_callback('/\?/', function () use (&$i, $formatted) {
            return $formatted[$i++] ?? '?';
        }, $sql) ?? $sql;
    }

    private static function formatBinding(mixed $value): string
    {
        return match (true) {
            $value === null            => 'NULL',
            is_bool($value)            => $value ? '1' : '0',
            is_int($value), is_float($value) => (string) $value,
            $value instanceof \DateTimeInterface => "'" . $value->format('Y-m-d H:i:s') . "'",
            is_object($value) && method_exists($value, '__toString') => "'" . self::escape((string) $value) . "'",
            is_array($value)           => "'" . self::escape(json_encode($value, JSON_UNESCAPED_UNICODE) ?: '') . "'",
            default                    => "'" . self::escape((string) $value) . "'",
        };
    }

    private static function escape(string $value): string
    {
        return str_replace("'", "''", $value);
    }
}
