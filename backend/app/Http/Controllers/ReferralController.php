<?php

namespace App\Http\Controllers;

use App\Models\Referral;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ReferralController extends Controller
{
    public function claim(Request $request): JsonResponse
    {
        try {
            $request->validate(['referral_code' => 'required|string|max:8']);
        } catch (ValidationException $e) {
            $first = collect($e->errors())->flatten()->first();

            return response()->json(['error' => $first ?? 'Invalid input.'], 422);
        }

        $code = strtoupper($request->input('referral_code'));
        $user = $request->user();

        $referrer = User::where('referral_code', $code)->first();

        if (! $referrer) {
            return response()->json(['error' => 'Invalid referral code.'], 422);
        }

        if ($referrer->id === $user->id) {
            return response()->json(['error' => 'You cannot use your own referral code.'], 422);
        }

        // Idempotent: only set if not already attributed.
        if (! $user->referred_by_user_id) {
            $user->update(['referred_by_user_id' => $referrer->id]);
        }

        return response()->json(null, 204);
    }

    public function stats(Request $request): JsonResponse
    {
        $user = $request->user();

        $signupsCount = User::where('referred_by_user_id', $user->id)->count();

        $conversionsCount = Referral::where('referrer_user_id', $user->id)
            ->whereIn('status', ['hold', 'completed'])
            ->count();

        $creditsEarnedCents = Referral::where('referrer_user_id', $user->id)
            ->where('status', 'completed')
            ->count() * 1000;

        $creditsPendingCents = Referral::where('referrer_user_id', $user->id)
            ->where('status', 'hold')
            ->count() * 1000;

        return response()->json([
            'referral_code' => $user->referral_code,
            'share_url' => config('daemon8.site_url').'/join/'.$user->referral_code,
            'signups_count' => $signupsCount,
            'conversions_count' => $conversionsCount,
            'credits_earned_cents' => $creditsEarnedCents,
            'credits_pending_cents' => $creditsPendingCents,
        ]);
    }
}
