<?php

namespace App\Services;

use App\Models\License;

class LicenseSigningService
{
    private ?string $secretKey = null;

    public function sign(License $license, string $machine): string
    {
        $statusData = $license->deriveStatus();

        $payload = json_encode([
            'key_v' => config('daemon8.license_key_v'),
            'key' => $license->id,
            'email' => $license->email,
            'expires' => $license->expires_at?->format('Y-m-d'),
            'machine' => $machine,
            'valid_until' => now()->addHours(config('daemon8.token_validity_hours'))->toISOString(),
            'server_time' => now()->toISOString(),
            // v2: status and days_remaining let the daemon surface renewal context
            // to the LLM via get_info() without a separate API call.
            'status' => $statusData['status'],
            'days_remaining' => $statusData['days_remaining'],
            'tier' => $license->tier ?? 'pro',
        ]);

        $signature = sodium_crypto_sign_detached($payload, $this->getSecretKey());

        return base64_encode($payload).'.'.base64_encode($signature);
    }

    private function getSecretKey(): string
    {
        if ($this->secretKey !== null) {
            return $this->secretKey;
        }

        $encoded = (string) config('daemon8.license_private_key');
        if ($encoded === '') {
            throw new InvalidLicenseSigningKeyException(
                'license signing seed is not configured (daemon8.license_private_key)'
            );
        }

        $seed = base64_decode($encoded, strict: true);
        if ($seed === false) {
            throw new InvalidLicenseSigningKeyException(
                'license signing seed is not valid base64'
            );
        }

        if (strlen($seed) !== SODIUM_CRYPTO_SIGN_SEEDBYTES) {
            throw new InvalidLicenseSigningKeyException(sprintf(
                'license signing seed must be %d bytes, got %d',
                SODIUM_CRYPTO_SIGN_SEEDBYTES,
                strlen($seed)
            ));
        }

        $keypair = sodium_crypto_sign_seed_keypair($seed);

        return $this->secretKey = sodium_crypto_sign_secretkey($keypair);
    }
}
