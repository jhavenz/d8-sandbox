<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Services\LicenseSigningService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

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

        // Transaction + lockForUpdate makes the "first call binds the machine"
        // branch race-safe: two concurrent first-binders can't both pass the
        // machine_id === null check because the row is held until commit.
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

        $token = $signer->sign($result['license'], $machine);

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
