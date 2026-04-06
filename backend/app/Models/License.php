<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
        'machine_id',
        'stripe_customer_id',
        'stripe_subscription_id',
        'expires_at',
        'activated_at',
        'last_verified_at',
    ];

    protected function casts(): array
    {
        return [
            'expires_at' => 'date',
            'activated_at' => 'datetime',
            'last_verified_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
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
