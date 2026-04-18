<?php

declare(strict_types=1);

return [
    'enabled'   => env('DAEMON8_ENABLED', true),
    'url'       => env('DAEMON8_URL', 'http://localhost:9077/ingest'),
    'app'       => env('DAEMON8_APP', null),
    'debug'     => env('DAEMON8_DEBUG', false),

    'transport' => [
        'mode'       => env('DAEMON8_TRANSPORT', 'curl_multi'),
        'timeout_ms' => 50,
        'batch_size' => 100,
    ],

    'mask' => [
        'fields'  => ['password', 'password_confirmation', 'token', 'api_key', 'secret', 'authorization'],
        'headers' => ['authorization', 'cookie', 'x-api-key'],
    ],

    'watchers' => [
        \Daemon8\Laravel\Watchers\RequestWatcher::class      => ['enabled' => env('DAEMON8_WATCH_REQUEST', true), 'size_limit' => 65536],
        \Daemon8\Laravel\Watchers\QueryWatcher::class        => ['enabled' => env('DAEMON8_WATCH_QUERY', true), 'slow' => 100, 'all' => false],
        \Daemon8\Laravel\Watchers\TransactionWatcher::class  => ['enabled' => env('DAEMON8_WATCH_TRANSACTIONS', true)],
        \Daemon8\Laravel\Watchers\HttpClientWatcher::class   => ['enabled' => env('DAEMON8_WATCH_HTTP_CLIENT', true)],
        \Daemon8\Laravel\Watchers\ExceptionWatcher::class    => ['enabled' => env('DAEMON8_WATCH_EXCEPTIONS', true)],
        \Daemon8\Laravel\Watchers\LogWatcher::class          => ['enabled' => env('DAEMON8_WATCH_LOG', true), 'level' => 'warning'],
        \Daemon8\Laravel\Watchers\JobWatcher::class          => ['enabled' => env('DAEMON8_WATCH_JOBS', true)],
        \Daemon8\Laravel\Watchers\AuthWatcher::class         => ['enabled' => env('DAEMON8_WATCH_AUTH', true)],
        \Daemon8\Laravel\Watchers\NotificationWatcher::class => ['enabled' => env('DAEMON8_WATCH_NOTIFICATIONS', true)],
        \Daemon8\Laravel\Watchers\ScheduleWatcher::class     => ['enabled' => env('DAEMON8_WATCH_SCHEDULE', true)],
        \Daemon8\Laravel\Watchers\MigrationWatcher::class    => ['enabled' => env('DAEMON8_WATCH_MIGRATIONS', true)],
        \Daemon8\Laravel\Watchers\CacheWatcher::class        => ['enabled' => env('DAEMON8_WATCH_CACHE', false)],
        \Daemon8\Laravel\Watchers\ModelWatcher::class        => ['enabled' => env('DAEMON8_WATCH_MODELS', false), 'events' => ['created', 'updated', 'deleted']],
        \Daemon8\Laravel\Watchers\MailWatcher::class         => ['enabled' => env('DAEMON8_WATCH_MAIL', false)],
        \Daemon8\Laravel\Watchers\RedisWatcher::class        => ['enabled' => env('DAEMON8_WATCH_REDIS', false)],
    ],
];
