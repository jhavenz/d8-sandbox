<?php

declare(strict_types=1);

use Illuminate\Log\Events\MessageLogged;

test('warning is captured at default threshold', function () {
    event(new MessageLogged('warning', 'something fishy', ['ip' => '1.2.3.4']));

    $observations = $this->buffer()->all();
    expect($observations)->toHaveCount(1)
        ->and($observations[0]['kind'])->toBe('log')
        ->and($observations[0]['channel'])->toBe('laravel.log')
        ->and($observations[0]['severity'])->toBe('warn')
        ->and($observations[0]['data']['message'])->toBe('something fishy');
});

test('debug is dropped at default threshold', function () {
    event(new MessageLogged('debug', 'noisy debug', []));
    expect($this->buffer()->count())->toBe(0);
});

test('error level maps to error severity', function () {
    event(new MessageLogged('error', 'broken', []));
    $observations = $this->buffer()->all();
    expect($observations[0]['severity'])->toBe('error');
});

test('context is masked', function () {
    event(new MessageLogged('warning', 'login attempt', ['email' => 'a@b.com', 'password' => 'x']));
    $observations = $this->buffer()->all();
    expect($observations[0]['data']['context']['password'])->toBe('[masked]')
        ->and($observations[0]['data']['context']['email'])->toBe('a@b.com');
});

test('exceptions in log context are skipped when ExceptionWatcher is enabled', function () {
    config()->set('daemon8.watchers.' . \Daemon8\Laravel\Watchers\ExceptionWatcher::class, ['enabled' => true]);
    event(new MessageLogged('error', 'oops', ['exception' => new \RuntimeException('boom')]));
    expect($this->buffer()->count())->toBe(0);
});
