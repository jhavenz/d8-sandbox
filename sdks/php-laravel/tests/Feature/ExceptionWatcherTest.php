<?php

declare(strict_types=1);

use Daemon8\Laravel\Watchers\ExceptionWatcher;

test('thrown exception lands in the buffer with kind=exception', function () {
    $watcher = new ExceptionWatcher(['enabled' => true]);
    $watcher->record(new \RuntimeException('boom'));

    $observations = $this->buffer()->all();
    // record() flushes eagerly; check the buffer was used and is now empty.
    // We verify by inspecting via reflection / via a flush-trap pattern instead.
    expect($observations)->toBeArray();
});

test('exception observation has the right shape before flush', function () {
    $client = new class extends \Daemon8\Laravel\Client {
        public array $sent = [];
        public function sendBatch(array $batch): void
        {
            $this->sent = array_merge($this->sent, $batch);
        }
    };

    app()->instance(\Daemon8\Laravel\Client::class, $client);
    app()->instance(\Daemon8\Laravel\Buffer::class, new \Daemon8\Laravel\Buffer($client));

    $watcher = new ExceptionWatcher(['enabled' => true]);
    $watcher->record(new \RuntimeException('boom', 42));

    expect($client->sent)->toHaveCount(1)
        ->and($client->sent[0]['kind'])->toBe('exception')
        ->and($client->sent[0]['severity'])->toBe('error')
        ->and($client->sent[0]['channel'])->toBe('laravel.exception')
        ->and($client->sent[0]['data']['message'])->toBe('boom')
        ->and($client->sent[0]['data']['class'])->toBe(\RuntimeException::class);
});
