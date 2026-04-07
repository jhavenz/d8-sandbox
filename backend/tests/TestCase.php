<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Every test request defaults to the trusted Origin so the
        // VerifyOrigin middleware lets it through. Individual tests can
        // override per-request via withHeaders() to simulate cross-site
        // attackers or missing Origin.
        $this->withHeader('Origin', (string) config('daemon8.site_url'));
    }
}
