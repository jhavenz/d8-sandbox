<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Referral extends Model
{
    use HasUlids;

    protected $fillable = [
        'referrer_user_id',
        'referee_user_id',
        'stripe_event_key',
        'status',
        'hold_until',
        'referrer_credited_at',
    ];

    protected function casts(): array
    {
        return [
            'hold_until' => 'datetime',
            'referrer_credited_at' => 'datetime',
        ];
    }

    public function referrer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'referrer_user_id');
    }

    public function referee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'referee_user_id');
    }

    /** Holds whose timer has elapsed and are ready to be credited. */
    public function scopePendingRewards(Builder $query): void
    {
        $query->where('status', 'hold')->where('hold_until', '<=', now());
    }

    /** Holds that have exceeded the 90-day max window (referrer never upgraded). */
    public function scopeStaleHolds(Builder $query): void
    {
        $query->where('status', 'hold')->where('created_at', '<', now()->subDays(90));
    }
}
