<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function fromTrustedOrigin(): static
    {
        return $this->withHeader('Origin', (string) config('daemon8.site_url'));
    }
}
