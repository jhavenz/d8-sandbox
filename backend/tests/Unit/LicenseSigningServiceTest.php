<?php

namespace Tests\Unit;

use App\Models\License;
use App\Services\InvalidLicenseSigningKeyException;
use App\Services\LicenseSigningService;
use ReflectionClass;
use Tests\TestCase;

class LicenseSigningServiceTest extends TestCase
{
    private function invokeGetSecretKey(LicenseSigningService $service): string
    {
        $method = (new ReflectionClass($service))->getMethod('getSecretKey');

        return $method->invoke($service);
    }

    public function test_sign_throws_when_seed_is_empty(): void
    {
        config(['daemon8.license_private_key' => '']);

        $this->expectException(InvalidLicenseSigningKeyException::class);

        $this->invokeGetSecretKey(new LicenseSigningService);
    }

    public function test_sign_throws_when_seed_is_not_base64(): void
    {
        config(['daemon8.license_private_key' => 'not@valid@base64!']);

        $this->expectException(InvalidLicenseSigningKeyException::class);

        $this->invokeGetSecretKey(new LicenseSigningService);
    }

    public function test_sign_throws_when_seed_is_wrong_length(): void
    {
        config(['daemon8.license_private_key' => base64_encode(random_bytes(16))]);

        $this->expectException(InvalidLicenseSigningKeyException::class);

        $this->invokeGetSecretKey(new LicenseSigningService);
    }

    public function test_sign_succeeds_with_valid_32_byte_seed(): void
    {
        config(['daemon8.license_private_key' => base64_encode(random_bytes(32))]);

        $license = new License([
            'id' => 'k_test',
            'email' => 'x@y.test',
            'expires_at' => now()->addYear(),
        ]);

        $token = (new LicenseSigningService)->sign($license, 'machine-hash');

        $this->assertIsString($token);
        $this->assertStringContainsString('.', $token);
    }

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
