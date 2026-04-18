<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Notifications\Events\NotificationFailed;
use Illuminate\Notifications\Events\NotificationSending;
use Illuminate\Notifications\Events\NotificationSent;

class NotificationWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $events = $app['events'];
        $events->listen(NotificationSending::class, fn (NotificationSending $e) => $this->emit('sending', 'debug', $e));
        $events->listen(NotificationSent::class, fn (NotificationSent $e) => $this->emit('sent', 'info', $e));
        $events->listen(NotificationFailed::class, fn (NotificationFailed $e) => $this->emit('failed', 'error', $e));
    }

    private function emit(string $eventName, string $severity, object $event): void
    {
        $notifiable = $event->notifiable ?? null;

        $this->push([
            'kind'     => 'custom',
            'severity' => $severity,
            'channel'  => 'laravel.notification',
            'data'     => [
                'event'              => $eventName,
                'notifiable_type'    => is_object($notifiable) ? $notifiable::class : null,
                'notifiable_id'      => is_object($notifiable) && property_exists($notifiable, 'id') ? $notifiable->id : null,
                'notification_class' => isset($event->notification) && is_object($event->notification) ? $event->notification::class : null,
                'channel'            => $event->channel ?? null,
            ],
        ]);
    }
}
