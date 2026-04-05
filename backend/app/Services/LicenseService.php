<?php

namespace App\Services;

use App\Models\License;
use App\Models\User;

class LicenseService
{
    public function generateKey(): string
    {
        $chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        $key = 'k_';
        $bytes = random_bytes(24);
        for ($i = 0; $i < 24; $i++) {
            $key .= $chars[ord($bytes[$i]) % strlen($chars)];
        }

        return $key;
    }

    public function createTrialLicense(User $user): License
    {
        return License::create([
            'id' => $this->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addDays(config('daemon8.trial_days')),
        ]);
    }

    public function createPaidLicense(User $user, string $customerId, string $subscriptionId): License
    {
        return License::create([
            'id' => $this->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => $customerId,
            'stripe_subscription_id' => $subscriptionId,
            'expires_at' => now()->addYear(),
        ]);
    }

    public function upgrade(string $email, string $customerId, string $subscriptionId): License
    {
        $license = License::where('email', $email)
            ->whereNull('stripe_subscription_id')
            ->firstOrFail();

        $license->update([
            'stripe_customer_id' => $customerId,
            'stripe_subscription_id' => $subscriptionId,
            'expires_at' => now()->addYear(),
        ]);

        return $license;
    }

    public function extend(string $subscriptionId): License
    {
        $license = License::where('stripe_subscription_id', $subscriptionId)->firstOrFail();

        $license->update([
            'expires_at' => now()->addYear(),
        ]);

        return $license;
    }

    public function nullifySubscription(string $subscriptionId): License
    {
        $license = License::where('stripe_subscription_id', $subscriptionId)->firstOrFail();

        $license->update([
            'stripe_customer_id' => null,
            'stripe_subscription_id' => null,
        ]);

        return $license;
    }
}
