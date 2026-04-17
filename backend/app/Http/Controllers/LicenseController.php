<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Models\MachinePing;
use App\Services\LicenseService;
use App\Services\ReassignmentLimitException;
use App\Services\ReassignmentService;
use App\Services\StripeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LicenseController extends Controller
{
    public function index(
        Request $request,
        ReassignmentService $reassignments,
        LicenseService $licenseService,
    ): JsonResponse {
        $licenses = $request->user()
            ->licenses()
            ->with(['reassignments' => function ($query) {
                $query->where(
                    'reassigned_at',
                    '>=',
                    now()->subDays((int) config('daemon8.reassignment_window_days'))
                );
            }])
            ->orderByDesc('created_at')
            ->get();

        if (! $licenses->contains('tier', 'free')) {
            $free = $licenseService->createFreeLicense($request->user());
            $licenses = $licenses->push($free);
        }

        $payload = $licenses->map(function (License $license) use ($reassignments) {
            ['status' => $status, 'days_remaining' => $daysRemaining] = $license->deriveStatus();
            $data = $license->toArray();
            $data['status'] = $status;
            $data['days_remaining'] = $daysRemaining;
            $data['reassignment_status'] = $reassignments->status($license);

            return $data;
        });

        return response()->json($payload);
    }

    public function deactivate(
        Request $request,
        License $license,
        ReassignmentService $reassignments,
    ): JsonResponse {
        if ($license->user_id !== $request->user()->id) {
            abort(403);
        }

        try {
            $status = $reassignments->recordAndDeactivate($license);
        } catch (ReassignmentLimitException $e) {
            return response()->json([
                'error' => 'reassignment limit reached',
                'reassignment_status' => $e->status,
            ], 429);
        }

        return response()->json([
            'ok' => true,
            'reassignment_status' => $status,
        ]);
    }

    public function remove(
        Request $request,
        License $license,
        LicenseService $licenses,
        StripeService $stripe,
    ): JsonResponse {
        if ($license->user_id !== $request->user()->id) {
            abort(403);
        }

        try {
            $updated = $licenses->scheduleCancellation($license, $stripe);
        } catch (\RuntimeException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        } catch (\Throwable $e) {
            report($e);

            return response()->json(['error' => 'cancellation failed'], 502);
        }

        return response()->json([
            'ok' => true,
            'cancelled_at' => $updated->cancelled_at->toIso8601String(),
            'expires_at' => $updated->expires_at->toIso8601String(),
        ]);
    }

    public function free(Request $request, LicenseService $licenses): JsonResponse
    {
        $license = $request->user()->licenses()->where('tier', 'free')->first()
            ?? $licenses->createFreeLicense($request->user());

        ['status' => $status, 'days_remaining' => $daysRemaining] = $license->deriveStatus();

        return response()->json([
            ...$license->toArray(),
            'status' => $status,
            'days_remaining' => $daysRemaining,
        ]);
    }

    public function stripeCustomer(Request $request, License $license): JsonResponse
    {
        if ($license->user_id !== $request->user()->id) {
            abort(403);
        }

        return response()->json([
            'stripe_customer_id' => $license->stripe_customer_id,
        ]);
    }

    public function devices(Request $request, License $license): JsonResponse
    {
        if ($license->user_id !== $request->user()->id) {
            abort(403);
        }

        $devices = MachinePing::where('license_id', $license->id)
            ->orderByDesc('last_seen_at')
            ->get(['machine_id', 'os', 'os_version', 'daemon_version', 'last_seen_at']);

        return response()->json($devices->map(fn (MachinePing $ping) => [
            'machine_id' => $ping->machine_id,
            'os' => $ping->os,
            'os_version' => $ping->os_version,
            'daemon_version' => $ping->daemon_version,
            'last_seen_at' => $ping->last_seen_at?->toISOString(),
        ]));
    }
}
