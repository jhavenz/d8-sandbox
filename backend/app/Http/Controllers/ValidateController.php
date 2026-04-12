<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Services\EmailService;
use App\Services\LicenseSigningService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ValidateController extends Controller
{
    private const MAX_KEY_LENGTH = 30;

    private const MIN_MACHINE_LENGTH = 8;

    private const MAX_MACHINE_LENGTH = 128;

    public function validate(Request $request, LicenseSigningService $signer): Response
    {
        $key = $request->input('key');
        $machine = $request->input('machine');

        if (
            ! is_string($key) || ! is_string($machine)
            || strlen($key) > self::MAX_KEY_LENGTH
            || strlen($machine) < self::MIN_MACHINE_LENGTH
            || strlen($machine) > self::MAX_MACHINE_LENGTH
            || ! str_starts_with($key, 'k_')
        ) {
            return $this->jsonResponse(400, ['error' => 'invalid request']);
        }

        // lockForUpdate makes "first call binds the machine" race-safe.
        try {
            $result = DB::transaction(function () use ($key, $machine) {
                $license = License::whereKey($key)->lockForUpdate()->first();

                if (! $license) {
                    return ['status' => 401, 'body' => ['error' => 'invalid license key']];
                }

                if ($license->isExpired() && ! $license->hasPaidSubscription()) {
                    return ['status' => 402, 'body' => ['error' => 'subscription expired']];
                }

                if ($license->machine_id === null) {
                    $license->update([
                        'machine_id' => $machine,
                        'activated_at' => now(),
                        'last_verified_at' => now(),
                    ]);
                } elseif ($license->machine_id !== $machine) {
                    return ['status' => 403, 'body' => ['error' => 'license bound to another machine']];
                } else {
                    $license->update(['last_verified_at' => now()]);
                }

                return ['status' => 200, 'license' => $license];
            });
        } catch (\Throwable $e) {
            report($e);

            return $this->jsonResponse(500, ['error' => 'internal error']);
        }

        if ($result['status'] !== 200) {
            return $this->jsonResponse($result['status'], $result['body']);
        }

        $license = $result['license'];
        $token = $signer->sign($license, $machine);

        // 48-hour expiry warning: fire once per lapse cycle when the license is
        // in 'expiring' status and fewer than 2 days remain before cancellation.
        // Inline (not queued) — if Resend fails we log and return the token anyway.
        // The expiry_warning_sent_at flag ensures exactly one email per cycle.
        $statusData = $license->deriveStatus();
        if (
            $statusData['status'] === 'expiring'
            && ($statusData['days_remaining'] ?? PHP_INT_MAX) <= 2
            && $license->expiry_warning_sent_at === null
        ) {
            try {
                app(EmailService::class)->sendExpiryWarning($license->email);
                $license->update(['expiry_warning_sent_at' => now()]);
            } catch (\Throwable $e) {
                Log::error('expiry_warning_send_failed', [
                    'license_id' => $license->id,
                    'error' => $e->getMessage(),
                ]);
                // Do not retry: idempotency guard means a future verify call
                // will not re-trigger this branch (unless we explicitly reset the flag).
            }
        }

        return response($token, 200, ['Content-Type' => 'text/plain']);
    }

    private function jsonResponse(int $status, array $body): Response
    {
        return response(
            json_encode($body),
            $status,
            ['Content-Type' => 'application/json'],
        );
    }
}
