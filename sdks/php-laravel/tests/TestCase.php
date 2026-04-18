<?php

declare(strict_types=1);

namespace Daemon8\Laravel\Tests;

use Daemon8\Laravel\Buffer;
use Daemon8\Laravel\Daemon8ServiceProvider;
use Orchestra\Testbench\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function getPackageProviders($app): array
    {
        return [Daemon8ServiceProvider::class];
    }

    protected function defineEnvironment($app): void
    {
        $app['config']->set('daemon8.enabled', true);
        $app['config']->set('daemon8.transport.mode', 'sync');
        $app['config']->set('daemon8.url', 'http://127.0.0.1:1/ingest');
        $app['config']->set('daemon8.transport.batch_size', 100);
    }

    protected function buffer(): Buffer
    {
        return app(Buffer::class);
    }

    protected function setUp(): void
    {
        parent::setUp();
        $this->buffer()->clear();
    }
}
