<?php

namespace Tests\Unit;

use App\Services\LicenseSigningService;
use ReflectionClass;
use Tests\TestCase;

class LicenseSigningServiceTest extends TestCase
{
    // The secret key is derived once per instance from the seed and cached
    // on the service. Subsequent sign() calls must reuse the cached key
    // rather than re-running sodium_crypto_sign_seed_keypair.
    public function test_secret_key_is_cached_on_instance(): void
    {
        // Provide a valid 32-byte Ed25519 seed as base64 via config
        $seed = random_bytes(SODIUM_CRYPTO_SIGN_SEEDBYTES);
        config(['daemon8.license_private_key' => base64_encode($seed)]);

        $service = new LicenseSigningService;

        $reflection = new ReflectionClass($service);
        $property = $reflection->getProperty('secretKey');

        // Before any sign call -- cache is empty
        $this->assertNull($property->getValue($service));

        // Use getSecretKey directly through reflection (it's private)
        $method = $reflection->getMethod('getSecretKey');
        $first = $method->invoke($service);
        $second = $method->invoke($service);

        // Same bytes returned on both calls, cached after the first
        $this->assertSame($first, $second);
        $this->assertSame($first, $property->getValue($service));
        $this->assertSame(SODIUM_CRYPTO_SIGN_SECRETKEYBYTES, strlen($first));
    }
}
