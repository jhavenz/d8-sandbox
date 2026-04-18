<?php

namespace App\Http\Controllers;

use App\Models\License;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * Daemon-facing endpoint called during `daemon8 setup`.
 *
 * The setup wizard (daemon/crates/daemon/src/setup.rs) calls:
 *   GET /api/account-summary?key={license_key}&machine={machine_id}
 *
 * Returns tier and license count/index so the setup wizard can display
 * account info to the user during install.
 * This endpoint uses license-key auth (not session) and is rate-limited to 30/min.
 */
class AccountSummaryController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $key = $request->query('key', '');
        if (! $key || (! str_starts_with($key, 'k_') && ! str_starts_with($key, 'f_')) || strlen($key) > 30) {
            return response()->json(null, 404);
        }

        $machine = $request->query('machine', '');
        if ($machine) {
            Log::info('account_summary_request', ['key' => $key, 'machine' => $machine]);
        }

        $license = License::with(['user.licenses' => function ($query) {
            $query->orderBy('created_at');
        }])->find($key);

        if (! $license || ! $license->user) {
            return response()->json(null, 404);
        }

        $userLicenses = $license->user->licenses->values();
        $licenseCount = $userLicenses->count();
        $licenseIndex = $userLicenses->search(fn (License $l) => $l->id === $license->id);
        $licenseIndex = $licenseIndex !== false ? $licenseIndex + 1 : 1;

        return response()->json([
            'tier' => $license->tier,
            'license_count' => $licenseCount,
            'license_index' => $licenseIndex,
        ]);
    }
}
