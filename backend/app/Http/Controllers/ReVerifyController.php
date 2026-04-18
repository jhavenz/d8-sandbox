<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Services\StripeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReVerifyController extends Controller
{
    /**
     * POST /api/licenses/{license}/re-verify
     *
     * Force-refresh the license status for a known license ID. Called by the
     * dashboard when it needs to confirm subscription state (e.g. after Stripe
     * billing portal actions or subscription changes).
     */
    public function byLicenseId(Request $request, License $license): JsonResponse
    {
        if ($license->user_id !== $request->user()->id) {
            abort(403);
        }

        $status = $license->deriveStatus();

        return response()->json([
            'license_id' => $license->id,
            'status' => $status['status'],
            'days_remaining' => $status['days_remaining'],
            'expires_at' => $license->expires_at?->toISOString(),
        ]);
    }

    /**
     * POST /api/licenses/re-verify
     * Body: { "session_id": "{stripe_checkout_session_id}" }
     *
     * Alternate resolution path for the Pro activation banner. After a
     * successful checkout, the dashboard receives ?checkout=success&session_id=cs_xxx
     * but does not yet know the license ID (the webhook creates the license
     * asynchronously). This endpoint resolves the Stripe session → subscription
     * → license owned by the authenticated user.
     *
     * Returns 404 if the webhook has not yet fired and the license does not
     * exist; callers should render the success banner optimistically and allow
     * the daemon to re-verify on its next natural check cycle.
     */
    public function bySessionId(Request $request, StripeService $stripe): JsonResponse
    {
        $sessionId = $request->input('session_id');

        if (! is_string($sessionId) || ! str_starts_with($sessionId, 'cs_')) {
            return response()->json(['error' => 'invalid session_id'], 400);
        }

        try {
            $session = $stripe->retrieveCheckoutSession($sessionId);
        } catch (\Throwable) {
            // Any exception from the Stripe API (SDK errors, network failures, etc.)
            // is treated as "session not found" — callers should render optimistically.
            return response()->json(['error' => 'checkout session not found'], 404);
        }

        $subscriptionId = is_string($session->subscription)
            ? $session->subscription
            : $session->subscription?->id;

        if (! $subscriptionId) {
            return response()->json(['error' => 'no subscription on checkout session'], 404);
        }

        $license = $request->user()
            ->licenses()
            ->where('stripe_subscription_id', $subscriptionId)
            ->first();

        if (! $license) {
            // Webhook has not yet processed; 404 is the correct response.
            // The dashboard banner renders optimistically and the daemon will
            // re-verify on its natural schedule.
            return response()->json(['error' => 'license not found for session'], 404);
        }

        $status = $license->deriveStatus();

        return response()->json([
            'license_id' => $license->id,
            'status' => $status['status'],
            'days_remaining' => $status['days_remaining'],
            'expires_at' => $license->expires_at?->toISOString(),
        ]);
    }
}
