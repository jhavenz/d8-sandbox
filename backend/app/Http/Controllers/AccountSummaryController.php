<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Services\ReassignmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountSummaryController extends Controller
{
    public function show(Request $request, ReassignmentService $reassignments): JsonResponse
    {
        $key = $request->query('key', '');
        if (! $key || ! str_starts_with($key, 'k_') || strlen($key) > 30) {
            return response()->json(null, 404);
        }

        $license = License::with(['user.licenses' => function ($query) {
            $query->orderBy('created_at');
        }])->find($key);

        if (! $license || ! $license->user) {
            return response()->json(null, 404);
        }

        $isTrial = ! $license->hasPaidSubscription();

        $trialDaysRemaining = null;
        if ($isTrial && $license->expires_at && ! $license->isExpired()) {
            $trialDaysRemaining = (int) now()->diffInDays($license->expires_at, false);
        }

        $userLicenses = $license->user->licenses->values();
        $licenseCount = $userLicenses->count();
        $licenseIndex = $userLicenses->search(fn (License $l) => $l->id === $license->id);
        $licenseIndex = $licenseIndex !== false ? $licenseIndex + 1 : 1;

        $reassignmentStatus = $reassignments->status($license);
        $reassignmentsRemaining = max(0, $reassignmentStatus['limit'] - $reassignmentStatus['used']);

        return response()->json([
            'trial_days_remaining' => $trialDaysRemaining,
            'license_count' => $licenseCount,
            'license_index' => $licenseIndex,
            'reassignments_remaining' => $reassignmentsRemaining,
            'is_trial' => $isTrial,
        ]);
    }
}
