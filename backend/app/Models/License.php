<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class License extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $hidden = [
        'stripe_customer_id',
        'stripe_subscription_id',
    ];

    protected $fillable = [
        'id',
        'user_id',
        'email',
        'tier',
        'machine_id',
        'stripe_customer_id',
        'stripe_subscription_id',
        'expires_at',
        'cancelled_at',
        'past_due_since',
        'expiry_warning_sent_at',
        'activated_at',
        'last_verified_at',
    ];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'past_due_since' => 'datetime',
            'expiry_warning_sent_at' => 'datetime',
            'activated_at' => 'datetime',
            'last_verified_at' => 'datetime',
        ];
    }

    public function hasScheduledCancellation(): bool
    {
        return $this->cancelled_at !== null;
    }

    /**
     * Derive the v2 license status and days_remaining for the signed token payload.
     *
     * Status values: active | expiring | expired | past_due
     *
     * Derivation rules (evaluated in priority order):
     *  1. past_due_since set + ≤ 72h elapsed → past_due (grace window)
     *  2. past_due_since set + > 72h elapsed → expired (grace exhausted)
     *  3. No stripe_subscription_id (subscription nullified or never existed) → expired
     *  4. cancelled_at set + expires_at in future → expiring (cancel_at_period_end path)
     *  5. Active subscription, no issues → active (days_remaining null = ongoing)
     *
     * @return array{status: string, days_remaining: int|null}
     */
    public function deriveStatus(): array
    {
        // Free licenses are perpetually active with no expiry tracking.
        if ($this->tier === 'free') {
            return ['status' => 'active', 'days_remaining' => null];
        }

        // Past-due grace window: 72 hours from when Stripe first reported past_due.
        // Never overwritten once set; cleared only on payment recovery.
        if ($this->past_due_since !== null) {
            $hoursElapsed = (int) $this->past_due_since->diffInHours(now());
            if ($hoursElapsed >= 72) {
                return ['status' => 'expired', 'days_remaining' => 0];
            }
            $hoursRemaining = 72 - $hoursElapsed;

            return [
                'status' => 'past_due',
                'days_remaining' => (int) ceil($hoursRemaining / 24),
            ];
        }

        // Subscription nullified (customer.subscription.deleted or never upgraded) → expired.
        if ($this->stripe_subscription_id === null) {
            return ['status' => 'expired', 'days_remaining' => 0];
        }

        // cancel_at_period_end path: user scheduled cancellation from the dashboard.
        // In our model this is represented by cancelled_at being set while the Stripe
        // subscription is still active and expires_at holds the period-end date.
        if ($this->cancelled_at !== null && $this->expires_at?->isFuture()) {
            $hoursUntilExpiry = (int) now()->diffInHours($this->expires_at);
            $daysRemaining = max(0, (int) ceil($hoursUntilExpiry / 24));

            return ['status' => 'expiring', 'days_remaining' => $daysRemaining];
        }

        // Active subscription with no issues.
        return ['status' => 'active', 'days_remaining' => null];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reassignments(): HasMany
    {
        return $this->hasMany(LicenseReassignment::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->isPast();
    }

    public function hasPaidSubscription(): bool
    {
        return $this->stripe_subscription_id !== null;
    }
}
