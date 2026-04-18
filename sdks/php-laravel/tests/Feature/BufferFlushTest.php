<?php

declare(strict_types=1);

beforeEach(function () {
    $this->captured = new class {
        public array $batches = [];
    };
    $captured = $this->captured;

    $client = new class($captured) extends \Daemon8\Laravel\Client {
        public function __construct(private object $captured) {}
        public function sendBatch(array $batch): void
        {
            $this->captured->batches[] = $batch;
        }
    };

    app()->instance(\Daemon8\Laravel\Client::class, $client);
    app()->instance(\Daemon8\Laravel\Buffer::class, new \Daemon8\Laravel\Buffer($client));
});

test('buffer accumulates observations until flush', function () {
    $b = $this->buffer();
    $b->push(['kind' => 'log', 'data' => ['message' => 'a']]);
    $b->push(['kind' => 'log', 'data' => ['message' => 'b']]);
    expect($b->count())->toBe(2)
        ->and($this->captured->batches)->toBeEmpty();
});

test('flush empties the buffer and ships a batch', function () {
    $b = $this->buffer();
    $b->push(['kind' => 'log', 'data' => ['message' => 'x']]);
    $b->flush();

    expect($b->count())->toBe(0)
        ->and($this->captured->batches)->toHaveCount(1)
        ->and($this->captured->batches[0])->toHaveCount(1);
});

test('batch_size auto-flush triggers when threshold reached', function () {
    config()->set('daemon8.transport.batch_size', 3);
    $b = $this->buffer();
    $b->push(['data' => ['n' => 1]]);
    $b->push(['data' => ['n' => 2]]);
    expect($this->captured->batches)->toBeEmpty();

    $b->push(['data' => ['n' => 3]]);
    expect($b->count())->toBe(0)
        ->and($this->captured->batches)->toHaveCount(1)
        ->and($this->captured->batches[0])->toHaveCount(3);
});

test('flush is a no-op when buffer is empty', function () {
    $this->buffer()->flush();
    expect($this->captured->batches)->toBeEmpty();
});

test('clear empties without flushing', function () {
    $b = $this->buffer();
    $b->push(['data' => ['n' => 1]]);
    $b->clear();
    expect($b->count())->toBe(0)
        ->and($this->captured->batches)->toBeEmpty();
});
