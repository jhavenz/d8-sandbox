<?php

namespace App\Http\Controllers;

use App\Models\License;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LicenseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $licenses = $request->user()
            ->licenses()
            ->orderByDesc('created_at')
            ->get();

        return response()->json($licenses);
    }

    public function showByKey(string $key): JsonResponse
    {
        $license = License::find($key);

        if (! $license) {
            return response()->json(['error' => 'not found'], 404);
        }

        return response()->json($license);
    }

    public function activate(Request $request, string $key): JsonResponse
    {
        $license = License::find($key);

        if (! $license) {
            return response()->json(['error' => 'not found'], 404);
        }

        $license->update([
            'machine_id' => $request->input('machine'),
            'activated_at' => now(),
        ]);

        return response()->json($license);
    }

    public function verify(string $key): JsonResponse
    {
        $license = License::find($key);

        if (! $license) {
            return response()->json(['error' => 'not found'], 404);
        }

        $license->update(['last_verified_at' => now()]);

        return response()->json(['ok' => true]);
    }

    public function deactivate(Request $request, License $license): JsonResponse
    {
        if ($license->user_id !== $request->user()->id) {
            abort(403);
        }

        $license->update([
            'machine_id' => null,
            'activated_at' => null,
        ]);

        return response()->json(['ok' => true]);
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

    public function upgrade(Request $request): JsonResponse
    {
        $license = License::where('email', $request->input('email'))->first();

        if (! $license) {
            return response()->json(['error' => 'not found'], 404);
        }

        $license->update([
            'stripe_customer_id' => $request->input('stripe_customer_id'),
            'stripe_subscription_id' => $request->input('stripe_subscription_id'),
            'expires_at' => now()->addYear(),
        ]);

        return response()->json($license);
    }

    public function extend(string $stripeSubscriptionId): JsonResponse
    {
        $license = License::where('stripe_subscription_id', $stripeSubscriptionId)->first();

        if (! $license) {
            return response()->json(['error' => 'not found'], 404);
        }

        $license->update(['expires_at' => now()->addYear()]);

        return response()->json($license);
    }

    public function nullifySubscription(string $stripeSubscriptionId): JsonResponse
    {
        $license = License::where('stripe_subscription_id', $stripeSubscriptionId)->first();

        if (! $license) {
            return response()->json(['error' => 'not found'], 404);
        }

        $license->update([
            'stripe_customer_id' => null,
            'stripe_subscription_id' => null,
        ]);

        return response()->json($license);
    }
}
