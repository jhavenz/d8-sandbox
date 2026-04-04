<?php

namespace App\Services;

use App\Models\License;

class LicenseSigningService
{
    public function sign(License $license, string $machine): string
    {
        $payload = json_encode([
            'key' => $license->id,
            'email' => $license->email,
            'expires' => $license->expires_at->format('Y-m-d'),
            'machine' => $machine,
            'valid_until' => now()->addHours(config('daemon8.token_validity_hours'))->toISOString(),
            'server_time' => now()->toISOString(),
        ]);

        $secretKey = $this->getSecretKey();
        $signature = sodium_crypto_sign_detached($payload, $secretKey);

        return base64_encode($payload) . '.' . base64_encode($signature);
    }

    private function getSecretKey(): string
    {
        $seed = base64_decode(config('daemon8.license_private_key'));
        $keypair = sodium_crypto_sign_seed_keypair($seed);

        return sodium_crypto_sign_secretkey($keypair);
    }
}
