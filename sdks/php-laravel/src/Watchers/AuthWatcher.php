<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Watchers;

use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\Registered;
use Illuminate\Contracts\Foundation\Application;

class AuthWatcher extends Watcher
{
    public function register(Application $app): void
    {
        $events = $app['events'];
        $events->listen(Login::class, fn (Login $e) => $this->emit('login', 'info', $e->user, $e->guard ?? null));
        $events->listen(Logout::class, fn (Logout $e) => $this->emit('logout', 'info', $e->user, $e->guard ?? null));
        $events->listen(Registered::class, fn (Registered $e) => $this->emit('registered', 'info', $e->user, null));
        $events->listen(Failed::class, function (Failed $e) {
            $this->push([
                'kind'     => 'custom',
                'severity' => 'warn',
                'channel'  => 'laravel.auth',
                'data'     => $this->maskFields([
                    'event'       => 'failed',
                    'guard'       => $e->guard ?? null,
                    'credentials' => array_keys((array) ($e->credentials ?? [])),
                ]),
            ]);
        });
    }

    private function emit(string $eventName, string $severity, mixed $user, ?string $guard): void
    {
        $data = ['event' => $eventName, 'guard' => $guard];
        if (is_object($user)) {
            $data['user_id'] = method_exists($user, 'getAuthIdentifier') ? $user->getAuthIdentifier() : ($user->id ?? null);
            $data['user_email'] = $user->email ?? null;
        }

        $this->push([
            'kind'     => 'custom',
            'severity' => $severity,
            'channel'  => 'laravel.auth',
            'data'     => $data,
        ]);
    }
}
