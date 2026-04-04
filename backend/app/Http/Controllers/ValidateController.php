<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Services\LicenseSigningService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ValidateController extends Controller
{
    private const MAX_KEY_LENGTH = 30;
    private const MAX_MACHINE_LENGTH = 128;

    public function validate(Request $request, LicenseSigningService $signer): Response
    {
        $key = $request->input('key');
        $machine = $request->input('machine');

        if (
            ! is_string($key) || ! is_string($machine)
            || strlen($key) > self::MAX_KEY_LENGTH
            || strlen($machine) > self::MAX_MACHINE_LENGTH
            || ! str_starts_with($key, 'k_')
        ) {
            return response(
                json_encode(['error' => 'invalid request']),
                400,
                ['Content-Type' => 'application/json'],
            );
        }

        $license = License::find($key);

        if (! $license) {
            return response(
                json_encode(['error' => 'invalid license key']),
                401,
                ['Content-Type' => 'application/json'],
            );
        }

        if ($license->isExpired() && ! $license->hasPaidSubscription()) {
            return response(
                json_encode(['error' => 'subscription expired']),
                402,
                ['Content-Type' => 'application/json'],
            );
        }

        if ($license->machine_id === null) {
            $license->update([
                'machine_id' => $machine,
                'activated_at' => now(),
            ]);
        } elseif ($license->machine_id !== $machine) {
            return response(
                json_encode(['error' => 'license bound to another machine']),
                403,
                ['Content-Type' => 'application/json'],
            );
        }

        $license->update(['last_verified_at' => now()]);

        $token = $signer->sign($license, $machine);

        return response($token, 200, ['Content-Type' => 'text/plain']);
    }
}
