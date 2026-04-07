<?php

namespace App\Services;

use App\Models\License;
use App\Models\LicenseReassignment;
use Illuminate\Support\Facades\DB;

class ReassignmentService
{
    /**
     * Per-license rolling-window state for the dashboard.
     *
     * @return array{
     *     used: int,
     *     limit: int,
     *     window_days: int,
     *     next_available_at: string|null
     * }
     */
    public function status(License $license): array
    {
        $limit = (int) config('daemon8.reassignment_limit');
        $windowDays = (int) config('daemon8.reassignment_window_days');
        $windowStart = now()->subDays($windowDays);

        $recent = $license->reassignments()
            ->where('reassigned_at', '>=', $windowStart)
            ->orderBy('reassigned_at')
            ->get();

        $used = $recent->count();

        // next_available_at is when the OLDEST in-window reassignment falls
        // off, freeing a slot. null if there are no in-window reassignments.
        $nextAvailableAt = null;
        if ($used >= $limit && $recent->isNotEmpty()) {
            $nextAvailableAt = $recent->first()->reassigned_at
                ->copy()
                ->addDays($windowDays)
                ->toIso8601String();
        }

        return [
            'used' => $used,
            'limit' => $limit,
            'window_days' => $windowDays,
            'next_available_at' => $nextAvailableAt,
        ];
    }

    /**
     * Atomically record a reassignment and clear the license's machine
     * binding. Throws ReassignmentLimitException if the rolling-window
     * limit is already reached. Runs inside a transaction so the count
     * check and the insert happen under the same row lock -- two concurrent
     * deactivate requests can't both squeak past the limit.
     *
     * @return array the post-reassignment status payload
     *
     * @throws ReassignmentLimitException
     */
    public function recordAndDeactivate(License $license): array
    {
        return DB::transaction(function () use ($license) {
            // Re-fetch with a row lock so concurrent deactivate requests
            // serialize on this license.
            $locked = License::whereKey($license->id)->lockForUpdate()->firstOrFail();

            $status = $this->status($locked);

            if ($status['used'] >= $status['limit']) {
                throw new ReassignmentLimitException($status);
            }

            $machineBeingUnbound = $locked->machine_id;

            LicenseReassignment::create([
                'license_id' => $locked->id,
                'machine_id' => $machineBeingUnbound,
                'reassigned_at' => now(),
            ]);

            $locked->update([
                'machine_id' => null,
                'activated_at' => null,
            ]);

            return $this->status($locked->fresh());
        });
    }
}
