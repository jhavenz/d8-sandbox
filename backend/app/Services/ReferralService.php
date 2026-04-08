<?php

namespace App\Services;

use App\Models\Referral;
use App\Models\User;

class ReferralService
{
    public function createHoldRecord(User $referrer, User $referee, string $stripeEventKey): Referral
    {
        return Referral::create([
            'referrer_user_id' => $referrer->id,
            'referee_user_id' => $referee->id,
            'stripe_event_key' => $stripeEventKey,
            'status' => 'hold',
            'hold_until' => now()->addDays(14),
        ]);
    }
}
