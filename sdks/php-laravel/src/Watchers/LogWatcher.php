<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Log\Events\MessageLogged;
use Psr\Log\LogLevel;

class LogWatcher extends Watcher
{
    private const LEVELS = [
        LogLevel::DEBUG     => 0,
        LogLevel::INFO      => 1,
        LogLevel::NOTICE    => 2,
        LogLevel::WARNING   => 3,
        LogLevel::ERROR     => 4,
        LogLevel::CRITICAL  => 5,
        LogLevel::ALERT     => 6,
        LogLevel::EMERGENCY => 7,
    ];

    public function register(Application $app): void
    {
        $app['events']->listen(MessageLogged::class, [$this, 'record']);
    }

    public function record(MessageLogged $event): void
    {
        $level = strtolower((string) $event->level);
        $min = strtolower((string) $this->option('level', 'warning'));

        if ((self::LEVELS[$level] ?? 0) < (self::LEVELS[$min] ?? 3)) {
            return;
        }

        $context = (array) $event->context;
        if (isset($context['exception']) && $context['exception'] instanceof \Throwable) {
            $exceptionWatchers = (array) config('daemon8.watchers.' . ExceptionWatcher::class, []);
            if (($exceptionWatchers['enabled'] ?? true)) {
                return;
            }
        }

        $severity = match ($level) {
            LogLevel::EMERGENCY, LogLevel::ALERT, LogLevel::CRITICAL, LogLevel::ERROR => 'error',
            LogLevel::WARNING => 'warn',
            LogLevel::NOTICE, LogLevel::INFO => 'info',
            default => 'debug',
        };

        $this->push([
            'kind'     => 'log',
            'severity' => $severity,
            'channel'  => 'laravel.log',
            'data'     => [
                'level'   => $level,
                'message' => (string) $event->message,
                'context' => $this->maskFields($this->scrubExceptions($context)),
            ],
        ]);
    }

    private function scrubExceptions(array $context): array
    {
        foreach ($context as $key => $value) {
            if ($value instanceof \Throwable) {
                $context[$key] = ['class' => $value::class, 'message' => $value->getMessage()];
            }
        }
        return $context;
    }
}
