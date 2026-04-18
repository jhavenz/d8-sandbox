<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Daemon8\Laravel\Buffer;
use Illuminate\Contracts\Foundation\Application;

abstract class Watcher
{
    public function __construct(protected array $options = []) {}

    abstract public function register(Application $app): void;

    protected function option(string $key, mixed $default = null): mixed
    {
        return $this->options[$key] ?? $default;
    }

    protected function push(array $observation): void
    {
        if (! isset($observation['app'])) {
            $observation['app'] = (string) (config('daemon8.app') ?? config('app.name') ?? 'laravel');
        }
        try {
            app(Buffer::class)->push($observation);
        } catch (\Throwable) {
            // Never crash the host
        }
    }

    protected function flush(): void
    {
        try {
            app(Buffer::class)->flush();
        } catch (\Throwable) {
            // Never crash the host
        }
    }

    protected function maskFields(array $data): array
    {
        return \Daemon8\Laravel\Support\DataMasker::mask($data, (array) config('daemon8.mask.fields', []));
    }

    protected function maskHeaders(array $headers): array
    {
        return \Daemon8\Laravel\Support\DataMasker::maskHeaders($headers, (array) config('daemon8.mask.headers', []));
    }
}
