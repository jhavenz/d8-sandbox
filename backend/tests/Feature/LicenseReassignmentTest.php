<?php

namespace Tests\Feature;

use App\Models\License;
use App\Models\LicenseReassignment;
use App\Models\User;
use App\Services\LicenseService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LicenseReassignmentTest extends TestCase
{
    use RefreshDatabase;

    private const MACHINE_A = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

    private function makeUserWithLicense(array $licenseOverrides = []): array
    {
        $user = User::create([
            'email' => 'rl-'.uniqid().'@example.com',
            'name' => 'Test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);

        $license = License::create(array_merge([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addYear(),
            'machine_id' => self::MACHINE_A,
            'activated_at' => now(),
        ], $licenseOverrides));

        return [$user, $license];
    }

    // First deactivate succeeds, records a row, nulls the binding
    public function test_first_deactivate_succeeds(): void
    {
        [$user, $license] = $this->makeUserWithLicense();

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertOk();
        $response->assertJson(['ok' => true]);

        $status = $response->json('reassignment_status');
        $this->assertSame(1, $status['used']);
        $this->assertSame(3, $status['limit']);
        $this->assertSame(7, $status['window_days']);
        $this->assertNull($status['next_available_at']);

        $license->refresh();
        $this->assertNull($license->machine_id);
        $this->assertNull($license->activated_at);

        $this->assertDatabaseCount('license_reassignments', 1);
        $this->assertDatabaseHas('license_reassignments', [
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_A,
        ]);
    }

    // Three deactivates in a row all succeed; fourth is blocked with 429
    public function test_fourth_deactivate_within_window_is_blocked(): void
    {
        [$user, $license] = $this->makeUserWithLicense();

        // Three successful deactivates -- re-bind a machine between each so
        // the next deactivate has something to unbind. DB::table bypasses
        // Eloquent dirty-tracking so the stale in-memory $license doesn't
        // skip the update.
        for ($i = 0; $i < 3; $i++) {
            DB::table('licenses')->where('id', $license->id)->update([
                'machine_id' => self::MACHINE_A,
                'activated_at' => now(),
            ]);
            $this->fromTrustedOrigin()->actingAs($user)
                ->postJson("/api/licenses/{$license->id}/deactivate")
                ->assertOk();
        }

        $this->assertDatabaseCount('license_reassignments', 3);

        // Fourth attempt: 429 with structured status
        DB::table('licenses')->where('id', $license->id)->update([
            'machine_id' => self::MACHINE_A,
            'activated_at' => now(),
        ]);
        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertStatus(429);
        $response->assertJson(['error' => 'reassignment limit reached']);

        $status = $response->json('reassignment_status');
        $this->assertSame(3, $status['used']);
        $this->assertSame(3, $status['limit']);
        $this->assertNotNull($status['next_available_at']);

        // Row count should still be 3 (the fourth was rejected, not recorded)
        $this->assertDatabaseCount('license_reassignments', 3);

        // License should still be bound (rejection rolled back the null)
        $license->refresh();
        $this->assertSame(self::MACHINE_A, $license->machine_id);
    }

    // Old rows outside the window don't count; user can deactivate again
    public function test_old_rows_outside_window_do_not_count(): void
    {
        [$user, $license] = $this->makeUserWithLicense();

        // Backfill three rows from 10 days ago (outside the 7-day window)
        for ($i = 0; $i < 3; $i++) {
            LicenseReassignment::create([
                'license_id' => $license->id,
                'machine_id' => self::MACHINE_A,
                'reassigned_at' => now()->subDays(10),
            ]);
        }

        // User should be able to deactivate normally
        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertOk();
        $this->assertSame(1, $response->json('reassignment_status.used'));
    }

    // Mixed: 2 in-window + 1 out-of-window = 2 used, 1 remaining
    public function test_mixed_window_counts_only_recent(): void
    {
        [$user, $license] = $this->makeUserWithLicense();

        // Two recent (in-window) + one ancient (out-of-window)
        LicenseReassignment::create([
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_A,
            'reassigned_at' => now()->subDays(10),
        ]);
        LicenseReassignment::create([
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_A,
            'reassigned_at' => now()->subDays(2),
        ]);
        LicenseReassignment::create([
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_A,
            'reassigned_at' => now()->subDays(1),
        ]);

        // Third deactivate (fills the window) should succeed
        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertOk();
        $this->assertSame(3, $response->json('reassignment_status.used'));
    }

    // next_available_at is the oldest in-window row + window_days
    public function test_next_available_at_is_oldest_plus_window(): void
    {
        [$user, $license] = $this->makeUserWithLicense();

        $oldest = now()->subDays(3);
        LicenseReassignment::create([
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_A,
            'reassigned_at' => $oldest,
        ]);
        LicenseReassignment::create([
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_A,
            'reassigned_at' => now()->subDays(2),
        ]);
        LicenseReassignment::create([
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_A,
            'reassigned_at' => now()->subDays(1),
        ]);

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertStatus(429);

        $nextAvailable = $response->json('reassignment_status.next_available_at');
        $this->assertNotNull($nextAvailable);

        $expected = $oldest->copy()->addDays(7);
        $actual = Carbon::parse($nextAvailable);
        $this->assertTrue(
            $actual->diffInSeconds($expected, true) < 5,
            "Expected next_available_at ~= {$expected->toIso8601String()}, got {$nextAvailable}"
        );
    }

    // Dashboard /api/licenses includes reassignment_status per license
    public function test_index_includes_reassignment_status(): void
    {
        [$user, $license] = $this->makeUserWithLicense();

        // One recent reassignment so `used` > 0
        LicenseReassignment::create([
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_A,
            'reassigned_at' => now()->subDay(),
        ]);

        $response = $this->actingAs($user)
            ->getJson('/api/licenses');

        $response->assertOk();
        $data = $response->json();
        $this->assertCount(1, $data);

        $this->assertArrayHasKey('reassignment_status', $data[0]);
        $this->assertSame(1, $data[0]['reassignment_status']['used']);
        $this->assertSame(3, $data[0]['reassignment_status']['limit']);
        $this->assertNull($data[0]['reassignment_status']['next_available_at']);
    }

    // Cross-license: reassignments on license A do not affect license B
    public function test_per_license_scope(): void
    {
        [$user, $licenseA] = $this->makeUserWithLicense();
        $licenseB = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addYear(),
            'machine_id' => self::MACHINE_A,
            'activated_at' => now(),
        ]);

        // Max out license A
        for ($i = 0; $i < 3; $i++) {
            LicenseReassignment::create([
                'license_id' => $licenseA->id,
                'machine_id' => self::MACHINE_A,
                'reassigned_at' => now()->subHours($i + 1),
            ]);
        }

        // License B should still be deactivatable
        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$licenseB->id}/deactivate");

        $response->assertOk();
        $this->assertSame(1, $response->json('reassignment_status.used'));
    }

    // Authorization: user cannot deactivate another user's license
    public function test_cannot_deactivate_other_users_license(): void
    {
        [, $license] = $this->makeUserWithLicense();
        $otherUser = User::create([
            'email' => 'other-'.uniqid().'@example.com',
            'name' => 'Other',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);

        $response = $this->fromTrustedOrigin()->actingAs($otherUser)
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertStatus(403);
        $this->assertDatabaseCount('license_reassignments', 0);
    }
}
