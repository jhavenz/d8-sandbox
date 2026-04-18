<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Mail\Events\MessageSent;

class MailWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $events = $app['events'];
        $events->listen(MessageSending::class, fn (MessageSending $e) => $this->emit('sending', 'debug', $e));
        $events->listen(MessageSent::class, fn (MessageSent $e) => $this->emit('sent', 'info', $e));
    }

    private function emit(string $eventName, string $severity, object $event): void
    {
        $message = $event->message ?? null;
        $to = [];
        if (is_object($message) && method_exists($message, 'getTo')) {
            $rawTo = $message->getTo();
            $to = is_array($rawTo) ? array_map(
                fn ($addr) => is_object($addr) && method_exists($addr, 'getAddress') ? $addr->getAddress() : (string) $addr,
                $rawTo
            ) : [];
        }

        $this->push([
            'kind'     => 'custom',
            'severity' => $severity,
            'channel'  => 'laravel.mail',
            'data'     => [
                'event'   => $eventName,
                'to'      => $to,
                'subject' => is_object($message) && method_exists($message, 'getSubject') ? $message->getSubject() : null,
                'mailer'  => $event->data['__laravel_notification_channel'] ?? ($event->data['mailer'] ?? null),
            ],
        ]);
    }
}
