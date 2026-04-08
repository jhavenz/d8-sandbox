<?php

namespace App\Services;

use App\Models\License;
use App\Models\LicenseReassignment;
use Illuminate\Support\Facades\DB;

class ReassignmentService
{
    /**
     * @return array{used:int,limit:int,window_days:int,next_available_at:string|null}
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

    // Count check and insert run under the same row lock so concurrent
    // deactivate requests can't both squeak past the limit.
    public function recordAndDeactivate(License $license): array
    {
        return DB::transaction(function () use ($license) {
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
