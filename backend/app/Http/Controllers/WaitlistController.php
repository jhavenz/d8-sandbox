<?php

namespace App\Http\Controllers;

use App\Models\Waitlist;
use App\Services\EmailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WaitlistController extends Controller
{
    public function check(string $email): JsonResponse
    {
        $entry = Waitlist::where('email', strtolower(trim($email)))->first();

        if (! $entry) {
            return response()->json(['error' => 'not found'], 404);
        }

        return response()->json(['confirmed' => $entry->confirmed]);
    }

    public function subscribe(Request $request, EmailService $emailService): JsonResponse
    {
        $email = strtolower(trim($request->input('email', '')));

        if (strlen($email) > 254 || ! str_contains($email, '@') || ! str_contains($email, '.')) {
            return response()->json(['error' => 'invalid email'], 400);
        }

        $token = $request->input('token');
        if (!is_string($token) || strlen($token) < 1) {
            return response()->json(['error' => 'token required'], 400);
        }

        $refresh = $request->boolean('refresh');

        $existing = Waitlist::where('email', $email)->first();

        if ($existing && $existing->confirmed) {
            return response()->json(['ok' => true]);
        }

        if ($existing && $refresh) {
            $existing->update(['token' => $token]);
        } elseif ($existing) {
            $token = $existing->token;
        } else {
            Waitlist::create([
                'email' => $email,
                'platform' => $request->input('platform', 'other'),
                'token' => $token,
            ]);
        }

        $confirmUrl = config('daemon8.site_url') . '/api/waitlist/confirm?token=' . $token;
        $emailService->sendWaitlistConfirmation($email, $confirmUrl);

        return response()->json(['ok' => true]);
    }

    public function confirm(Request $request): JsonResponse
    {
        $token = $request->input('token');

        if (! $token || strlen($token) > 36) {
            return response()->json(['error' => 'invalid token'], 400);
        }

        $entry = Waitlist::where('token', $token)->first();

        if (! $entry) {
            return response()->json(['error' => 'not found'], 404);
        }

        $entry->update([
            'confirmed' => true,
            'confirmed_at' => now(),
        ]);

        return response()->json(['ok' => true]);
    }
}
