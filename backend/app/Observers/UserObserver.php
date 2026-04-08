<?php

namespace App\Observers;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class UserObserver
{
    public function creating(User $user): void
    {
        if ($user->referral_code) {
            return;
        }

        $code = null;
        do {
            $code = strtoupper(Str::random(8));
        } while (DB::table('users')->where('referral_code', $code)->exists());

        $user->referral_code = $code;
    }
}
