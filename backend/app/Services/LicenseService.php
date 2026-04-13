<?php

namespace App\Services;

use App\Models\License;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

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

    public function createFreeLicense(User $user): License
    {
        return License::create([
            'id' => 'f_'.Str::random(24),
            'user_id' => $user->id,
            'email' => $user->email,
            'tier' => 'free',
        ]);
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

    // Caller must be inside a DB transaction. Stacking math preserves
    // unused trial days when upgrading mid-trial.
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

    // Caller must be inside a DB transaction. Stacking math: max(expires_at, now()) + 1y.
    // Throws ModelNotFoundException so the webhook handler can ack a doomed event.
    /** @return Collection<int, License> */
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
                // Clear the 48h warning flag so the next expiry cycle can
                // trigger a fresh warning if the user schedules cancellation again.
                'expiry_warning_sent_at' => null,
            ]);
        }

        return $licenses;
    }

    // Caller must be inside a DB transaction. Keeps expires_at so users
    // retain access until the period they already paid for ends.
    /** @return Collection<int, License> */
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
     * Schedule a single license for cancellation. If this is the last
     * uncancelled license on the subscription, schedule the entire subscription
     * to cancel at period end. Otherwise decrement the Stripe quantity now
     * with no proration so the next renewal invoice fires for the reduced count.
     * Idempotent: a second call on the same license is a no-op.
     */
    public function scheduleCancellation(License $license, StripeService $stripe): License
    {
        return DB::transaction(function () use ($license, $stripe) {
            $fresh = License::whereKey($license->id)->lockForUpdate()->firstOrFail();

            if ($fresh->cancelled_at !== null) {
                return $fresh;
            }

            if ($fresh->stripe_subscription_id === null) {
                throw new \RuntimeException('cannot cancel a trial license');
            }

            $subId = $fresh->stripe_subscription_id;

            $remaining = License::where('stripe_subscription_id', $subId)
                ->where('id', '!=', $fresh->id)
                ->whereNull('cancelled_at')
                ->lockForUpdate()
                ->count();

            if ($remaining === 0) {
                $stripe->scheduleSubscriptionCancelAtPeriodEnd($subId);
            } else {
                $stripe->decrementSubscriptionQuantity($subId, $remaining);
            }

            $fresh->update(['cancelled_at' => now()]);

            return $fresh->refresh();
        });
    }

    private function stackYear(?Carbon $expiresAt): Carbon
    {
        $base = $expiresAt && $expiresAt->isFuture() ? $expiresAt : now();

        return $base->copy()->addYear();
    }
}
