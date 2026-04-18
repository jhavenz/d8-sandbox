<?php

declare(strict_types=1);

namespace Daemon8\Laravel;

class Buffer
{
    private array $observations = [];

    public function __construct(private Client $client) {}

    public function push(array $observation): void
    {
        $this->observations[] = $observation;
        $batchSize = (int) config('daemon8.transport.batch_size', 100);
        if (count($this->observations) >= $batchSize) {
            $this->flush();
        }
    }

    public function flush(): void
    {
        if ($this->observations === []) {
            return;
        }
        $batch = $this->observations;
        $this->observations = [];
        $this->client->sendBatch($batch);
    }

    public function count(): int
    {
        return count($this->observations);
    }

    public function all(): array
    {
        return $this->observations;
    }

    public function clear(): void
    {
        $this->observations = [];
    }
}
