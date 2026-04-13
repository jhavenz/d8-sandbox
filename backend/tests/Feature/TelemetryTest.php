<?php

namespace Tests\Feature;

use App\Models\License;
use App\Models\User;
use App\Models\VerifyEvent;
use App\Services\LicenseService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class TelemetryTest extends TestCase
{
    use RefreshDatabase;

    private const VALID_MACHINE = 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789';

    private const MACHINE_ID = '550e8400-e29b-41d4-a716-446655440000';

    protected function setUp(): void
    {
        parent::setUp();
        RateLimiter::clear('validate-ip:127.0.0.1');
    }

    private function makeLicense(array $overrides = []): License
    {
        $email = 'tel-'.uniqid().'@example.com';
        $user = User::create([
            'email' => $email,
            'name' => 'Test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);

        return License::create(array_merge([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addYear(),
        ], $overrides));
    }

    public function test_verify_without_telemetry_extended_upserts_machine_ping_only(): void
    {
        $license = $this->makeLicense();
        RateLimiter::clear('validate-key:'.$license->id);

        $response = $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
            'machine_id' => self::MACHINE_ID,
            'os' => 'macos',
            'os_version' => '15.3.1',
            'env' => 'native',
            'daemon_version' => '0.9.0',
        ]);

        $response->assertOk();

        $this->assertDatabaseHas('machine_pings', [
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_ID,
            'os' => 'macos',
            'os_version' => '15.3.1',
            'env' => 'native',
            'daemon_version' => '0.9.0',
        ]);

        $this->assertDatabaseCount('verify_events', 0);
    }

    public function test_verify_with_telemetry_extended_creates_verify_event(): void
    {
        $license = $this->makeLicense();
        RateLimiter::clear('validate-key:'.$license->id);

        $response = $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
            'machine_id' => self::MACHINE_ID,
            'os' => 'macos',
            'os_version' => '15.3.1',
            'env' => 'native',
            'daemon_version' => '0.9.0',
            'telemetry_extended' => true,
            'uptime_hours' => 42,
            'tool_calls_bucket' => '21-100',
            'active_sources' => ['browser', 'http'],
            'browsers_used' => ['Chrome'],
            'tool_call_breakdown' => ['debug_observe' => '21-100', 'debug_act' => '1-20'],
        ]);

        $response->assertOk();

        $this->assertDatabaseHas('machine_pings', [
            'license_id' => $license->id,
            'machine_id' => self::MACHINE_ID,
        ]);

        $this->assertDatabaseCount('verify_events', 1);

        $event = VerifyEvent::first();
        $this->assertSame($license->id, $event->license_id);
        $this->assertSame(self::MACHINE_ID, $event->machine_id);
        $this->assertSame('macos', $event->os);
        $this->assertSame('15.3.1', $event->os_version);
        $this->assertSame('native', $event->env);
        $this->assertSame('0.9.0', $event->daemon_version);
        $this->assertSame(42, $event->uptime_hours);
        $this->assertSame('21-100', $event->tool_calls_bucket);
        $this->assertSame(['browser', 'http'], $event->active_sources);
        $this->assertTrue($event->extended);
        $this->assertSame('127.0.0.1', $event->ip);
        $this->assertSame(['Chrome'], $event->browsers_used);
        $this->assertSame(['debug_observe' => '21-100', 'debug_act' => '1-20'], $event->tool_call_breakdown);
        $this->assertNotNull($event->created_at);
    }

    public function test_verify_with_telemetry_extended_false_skips_verify_event(): void
    {
        $license = $this->makeLicense();
        RateLimiter::clear('validate-key:'.$license->id);

        $response = $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
            'machine_id' => self::MACHINE_ID,
            'telemetry_extended' => false,
        ]);

        $response->assertOk();
        $this->assertDatabaseCount('verify_events', 0);
    }

    public function test_multiple_verify_events_are_append_only(): void
    {
        $license = $this->makeLicense();
        RateLimiter::clear('validate-key:'.$license->id);

        for ($i = 0; $i < 3; $i++) {
            $this->postJson('/api/validate', [
                'key' => $license->id,
                'machine' => self::VALID_MACHINE,
                'machine_id' => self::MACHINE_ID,
                'telemetry_extended' => true,
                'daemon_version' => "0.9.$i",
            ])->assertOk();
        }

        $this->assertDatabaseCount('verify_events', 3);
        $this->assertDatabaseCount('machine_pings', 1);
    }
}
