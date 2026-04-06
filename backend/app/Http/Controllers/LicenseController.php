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

        return response()->json([
            'id' => $license->id,
            'expires_at' => $license->expires_at,
            'machine_id' => $license->machine_id,
            'activated_at' => $license->activated_at,
        ]);
    }

    public function activate(Request $request, string $key): JsonResponse
    {
        $license = License::find($key);

        if (! $license) {
            return response()->json(['error' => 'not found'], 404);
        }

        if ($license->machine_id !== null) {
            return response()->json(['error' => 'license already bound to a machine'], 403);
        }

        $machine = $request->input('machine');
        if (!is_string($machine) || strlen($machine) < 8 || strlen($machine) > 128) {
            return response()->json(['error' => 'invalid machine identifier'], 400);
        }

        $license->update([
            'machine_id' => $machine,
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
}
