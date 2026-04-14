<?php

namespace Tests\Feature;

use App\Models\License;
use App\Models\MachinePing;
use App\Models\User;
use App\Services\LicenseService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LicenseDevicesTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(array $overrides = []): User
    {
        return User::create(array_merge([
            'email' => 'user-'.uniqid().'@example.com',
            'name' => 'Test User',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ], $overrides));
    }

    private function makeLicense(User $user, array $overrides = []): License
    {
        return License::create(array_merge([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addYear(),
        ], $overrides));
    }

    private function makePing(License $license, array $overrides = []): MachinePing
    {
        return MachinePing::create(array_merge([
            'license_id' => $license->id,
            'machine_id' => 'test-machine-'.uniqid(),
            'os' => 'macOS',
            'os_version' => '15.3.2',
            'daemon_version' => '0.3.1',
            'last_seen_at' => now(),
        ], $overrides));
    }

    // ---- Auth guard ----

    public function test_devices_requires_authentication(): void
    {
        $user = $this->makeUser();
        $license = $this->makeLicense($user);

        $response = $this->getJson("/api/licenses/{$license->id}/devices");

        $response->assertStatus(401);
    }

    // ---- Ownership check ----

    public function test_devices_returns_403_for_wrong_owner(): void
    {
        $owner = $this->makeUser();
        $other = $this->makeUser();
        $license = $this->makeLicense($owner);

        $response = $this->actingAs($other)
            ->getJson("/api/licenses/{$license->id}/devices");

        $response->assertStatus(403);
    }

    // ---- Happy path: returns devices in last_seen_at DESC order ----

    public function test_devices_returns_pings_ordered_by_last_seen_at_desc(): void
    {
        $user = $this->makeUser();
        $license = $this->makeLicense($user);

        $older = $this->makePing($license, [
            'machine_id' => 'MacBook-Pro.local',
            'os' => 'macOS',
            'os_version' => '14.0.0',
            'daemon_version' => '0.2.0',
            'last_seen_at' => now()->subHours(2),
        ]);

        $newer = $this->makePing($license, [
            'machine_id' => 'Mac-Mini.local',
            'os' => 'macOS',
            'os_version' => '15.3.2',
            'daemon_version' => '0.3.1',
            'last_seen_at' => now()->subMinutes(5),
        ]);

        $response = $this->actingAs($user)
            ->getJson("/api/licenses/{$license->id}/devices");

        $response->assertOk();
        $data = $response->json();

        $this->assertCount(2, $data);

        // First row should be the more recently seen machine.
        $this->assertSame($newer->machine_id, $data[0]['machine_id']);
        $this->assertSame($older->machine_id, $data[1]['machine_id']);
    }

    // ---- Correct fields are present ----

    public function test_devices_response_contains_expected_fields(): void
    {
        $user = $this->makeUser();
        $license = $this->makeLicense($user);

        $this->makePing($license, [
            'machine_id' => 'MacBook-Pro.local',
            'os' => 'macOS',
            'os_version' => '15.3.2',
            'daemon_version' => '0.3.1',
            'last_seen_at' => now(),
        ]);

        $response = $this->actingAs($user)
            ->getJson("/api/licenses/{$license->id}/devices");

        $response->assertOk();
        $device = $response->json(0);

        $this->assertSame('MacBook-Pro.local', $device['machine_id']);
        $this->assertSame('macOS', $device['os']);
        $this->assertSame('15.3.2', $device['os_version']);
        $this->assertSame('0.3.1', $device['daemon_version']);
        $this->assertArrayHasKey('last_seen_at', $device);
        $this->assertNotNull($device['last_seen_at']);
    }

    // ---- Empty result when no pings ----

    public function test_devices_returns_empty_array_when_no_pings(): void
    {
        $user = $this->makeUser();
        $license = $this->makeLicense($user);

        $response = $this->actingAs($user)
            ->getJson("/api/licenses/{$license->id}/devices");

        $response->assertOk()->assertJson([]);
        $this->assertCount(0, $response->json());
    }

    // ---- Cross-license isolation: pings from another license are not returned ----

    public function test_devices_only_returns_pings_for_the_requested_license(): void
    {
        $user = $this->makeUser();
        $licenseA = $this->makeLicense($user);
        $licenseB = $this->makeLicense($user);

        $this->makePing($licenseA, ['machine_id' => 'machine-a']);
        $this->makePing($licenseB, ['machine_id' => 'machine-b']);

        $response = $this->actingAs($user)
            ->getJson("/api/licenses/{$licenseA->id}/devices");

        $response->assertOk();
        $data = $response->json();

        $this->assertCount(1, $data);
        $this->assertSame('machine-a', $data[0]['machine_id']);
    }
}
