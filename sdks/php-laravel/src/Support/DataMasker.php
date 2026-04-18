<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Support;

class DataMasker
{
    public const MASK = '[masked]';

    public static function mask(array $data, array $fields): array
    {
        if ($fields === []) {
            return $data;
        }
        $lowered = array_map('strtolower', $fields);
        return self::walk($data, $lowered);
    }

    public static function maskHeaders(array $headers, array $masked): array
    {
        if ($masked === []) {
            return $headers;
        }
        $lowered = array_map('strtolower', $masked);
        $out = [];
        foreach ($headers as $name => $value) {
            $out[$name] = in_array(strtolower((string) $name), $lowered, true) ? self::MASK : $value;
        }
        return $out;
    }

    private static function walk(array $data, array $loweredFields): array
    {
        foreach ($data as $key => $value) {
            if (is_string($key) && in_array(strtolower($key), $loweredFields, true)) {
                $data[$key] = self::MASK;
                continue;
            }
            if (is_array($value)) {
                $data[$key] = self::walk($value, $loweredFields);
            }
        }
        return $data;
    }
}
