<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Services\ReassignmentLimitException;
use App\Services\ReassignmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LicenseController extends Controller
{
    public function index(Request $request, ReassignmentService $reassignments): JsonResponse
    {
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

        // Attach reassignment status to each license for the dashboard.
        // Eager-loaded rows above keep this to one round-trip.
        $payload = $licenses->map(function (License $license) use ($reassignments) {
            $data = $license->toArray();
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

    public function stripeCustomer(Request $request, License $license): JsonResponse
    {
        if ($license->user_id !== $request->user()->id) {
            abort(403);
        }

        return response()->json([
            'stripe_customer_id' => $license->stripe_customer_id,
        ]);
    }
}
