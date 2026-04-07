<?php

namespace App\Services;

use App\Models\License;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Carbon;

class LicenseService
{
    public function generateKey(): string
    {
        $chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        $key = 'k_';
        for ($i = 0; $i < 24; $i++) {
            $key .= $chars[random_int(0, strlen($chars) - 1)];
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

    /**
     * Convert a trial license into a paid one. Stacking math preserves any
     * unused trial days -- upgrading mid-trial never forfeits paid-for time.
     * Caller must be inside a DB transaction so lockForUpdate is honored.
     */
    public function upgrade(string $email, string $customerId, string $subscriptionId): License
    {
        $license = License::where('email', $email)
            ->whereNull('stripe_subscription_id')
            ->lockForUpdate()
            ->firstOrFail();

        $license->update([
            'stripe_customer_id' => $customerId,
            'stripe_subscription_id' => $subscriptionId,
            'expires_at' => $this->stackYear($license->expires_at),
        ]);

        return $license;
    }

    /**
     * Extend every license bound to a Stripe subscription by one year using
     * stacking math: max(expires_at, now()) + 1 year. Customers who renew
     * early keep their remaining period; expired customers start fresh.
     *
     * Returns all licenses affected. Throws ModelNotFoundException if the
     * subscription has no licenses (webhook treats this as a 200 ack so
     * Stripe stops retrying a doomed event).
     *
     * Caller must be inside a DB transaction so lockForUpdate is honored.
     *
     * @return Collection<int, License>
     */
    public function extend(string $subscriptionId): Collection
    {
        $licenses = License::where('stripe_subscription_id', $subscriptionId)
            ->lockForUpdate()
            ->get();

        if ($licenses->isEmpty()) {
            throw (new ModelNotFoundException)->setModel(License::class);
        }

        foreach ($licenses as $license) {
            $license->update([
                'expires_at' => $this->stackYear($license->expires_at),
            ]);
        }

        return $licenses;
    }

    /**
     * Nullify Stripe IDs on every license bound to a subscription. The
     * licenses keep their expires_at so users retain access until the end
     * of the period they already paid for.
     *
     * Caller must be inside a DB transaction so lockForUpdate is honored.
     *
     * @return Collection<int, License>
     */
    public function nullifySubscription(string $subscriptionId): Collection
    {
        $licenses = License::where('stripe_subscription_id', $subscriptionId)
            ->lockForUpdate()
            ->get();

        if ($licenses->isEmpty()) {
            throw (new ModelNotFoundException)->setModel(License::class);
        }

        foreach ($licenses as $license) {
            $license->update([
                'stripe_customer_id' => null,
                'stripe_subscription_id' => null,
            ]);
        }

        return $licenses;
    }

    /**
     * Stacking math: if the existing expiry is in the future, add a year on
     * top of it. Otherwise start from now. Guarantees the customer never
     * loses paid time and never gets less than a full year.
     */
    private function stackYear(?Carbon $expiresAt): Carbon
    {
        $base = $expiresAt && $expiresAt->isFuture() ? $expiresAt : now();

        return $base->copy()->addYear();
    }
}
