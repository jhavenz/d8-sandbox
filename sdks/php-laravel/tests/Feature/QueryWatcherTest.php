<?php

declare(strict_types=1);

use Illuminate\Database\Connection;
use Illuminate\Database\Events\QueryExecuted;

test('slow query is captured', function () {
    config()->set('daemon8.watchers.' . \Daemon8\Laravel\Watchers\QueryWatcher::class, [
        'enabled' => true, 'slow' => 100, 'all' => false,
    ]);

    $conn = $this->createMock(Connection::class);
    event(new QueryExecuted('select * from users where id = ?', [1], 250.0, $conn));

    $observations = $this->buffer()->all();
    expect($observations)->toHaveCount(1)
        ->and($observations[0]['kind'])->toBe('query')
        ->and($observations[0]['channel'])->toBe('laravel.query')
        ->and($observations[0]['data']['duration_ms'])->toBe(250.0)
        ->and($observations[0]['data']['sql'])->toContain('1');
});

test('fast query below threshold is dropped', function () {
    config()->set('daemon8.watchers.' . \Daemon8\Laravel\Watchers\QueryWatcher::class, [
        'enabled' => true, 'slow' => 100, 'all' => false,
    ]);

    $conn = $this->createMock(Connection::class);
    event(new QueryExecuted('select 1', [], 5.0, $conn));

    expect($this->buffer()->count())->toBe(0);
});

test('all option captures every query regardless of duration', function () {
    config()->set('daemon8.watchers.' . \Daemon8\Laravel\Watchers\QueryWatcher::class, [
        'enabled' => true, 'slow' => 1000, 'all' => true,
    ]);
    // Re-resolve provider so the watcher picks up new options
    $watcher = new \Daemon8\Laravel\Watchers\QueryWatcher(['enabled' => true, 'slow' => 1000, 'all' => true]);
    $watcher->register($this->app);

    $conn = $this->createMock(Connection::class);
    event(new QueryExecuted('select 1', [], 1.0, $conn));

    expect($this->buffer()->count())->toBeGreaterThanOrEqual(1);
});

test('severity is warn for queries over 500ms', function () {
    config()->set('daemon8.watchers.' . \Daemon8\Laravel\Watchers\QueryWatcher::class, [
        'enabled' => true, 'slow' => 100, 'all' => false,
    ]);

    $conn = $this->createMock(Connection::class);
    event(new QueryExecuted('select 1', [], 750.0, $conn));

    $observations = $this->buffer()->all();
    expect($observations[0]['severity'])->toBe('warn');
});
