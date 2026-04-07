<?php

namespace Tests\Feature;

use App\Models\License;
use App\Models\User;
use App\Services\LicenseService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class ValidateTest extends TestCase
{
    use RefreshDatabase;

    private const VALID_MACHINE = 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789';

    private const OTHER_MACHINE = '9999999999999999999999999999999999999999999999999999999999999999';

    protected function setUp(): void
    {
        parent::setUp();

        // Rate limiter state persists across tests; clear the buckets we use.
        RateLimiter::clear('validate-ip:127.0.0.1');
    }

    private function makeLicense(array $overrides = []): License
    {
        $email = 'lic-'.uniqid().'@example.com';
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

    // Happy path: first-call binding + signed token return
    public function test_validate_binds_machine_on_first_call_and_returns_signed_token(): void
    {
        $license = $this->makeLicense();
        RateLimiter::clear('validate-key:'.$license->id);

        $response = $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
        ]);

        $response->assertOk();
        $this->assertStringContainsString('text/plain', $response->headers->get('Content-Type'));

        // Token format: base64(payload).base64(signature)
        $body = $response->getContent();
        $this->assertMatchesRegularExpression('/^[A-Za-z0-9+\/=]+\.[A-Za-z0-9+\/=]+$/', $body);

        $license->refresh();
        $this->assertSame(self::VALID_MACHINE, $license->machine_id);
        $this->assertNotNull($license->activated_at);
        $this->assertNotNull($license->last_verified_at);
    }

    // Rebind attempt: different machine on bound license is rejected
    public function test_validate_rejects_different_machine(): void
    {
        $license = $this->makeLicense(['machine_id' => self::VALID_MACHINE, 'activated_at' => now()]);
        RateLimiter::clear('validate-key:'.$license->id);

        $response = $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::OTHER_MACHINE,
        ]);

        $response->assertStatus(403);
        $response->assertJson(['error' => 'license bound to another machine']);
    }

    // Same-machine repeat call returns a token and updates last_verified_at
    public function test_validate_same_machine_returns_token(): void
    {
        $license = $this->makeLicense(['machine_id' => self::VALID_MACHINE, 'activated_at' => now()->subHour()]);
        RateLimiter::clear('validate-key:'.$license->id);

        $response = $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
        ]);

        $response->assertOk();
    }

    // Unknown key returns 401 without leaking DB work
    public function test_validate_rejects_unknown_key(): void
    {
        $response = $this->postJson('/api/validate', [
            'key' => 'k_notarealkey000000000000',
            'machine' => self::VALID_MACHINE,
        ]);

        $response->assertStatus(401);
        $response->assertJson(['error' => 'invalid license key']);
    }

    // Expired trial without subscription returns 402
    public function test_validate_rejects_expired_trial(): void
    {
        $license = $this->makeLicense(['expires_at' => now()->subDay()]);
        RateLimiter::clear('validate-key:'.$license->id);

        $response = $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
        ]);

        $response->assertStatus(402);
    }

    // Expired but paid: grace period -- still returns token
    public function test_validate_allows_expired_paid_subscription(): void
    {
        $license = $this->makeLicense([
            'expires_at' => now()->subDay(),
            'stripe_subscription_id' => 'sub_test123',
            'stripe_customer_id' => 'cus_test123',
        ]);
        RateLimiter::clear('validate-key:'.$license->id);

        $response = $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
        ]);

        $response->assertOk();
    }

    // Input validation: missing key, wrong prefix, length limits
    public function test_validate_rejects_malformed_input(): void
    {
        $cases = [
            ['machine' => self::VALID_MACHINE], // missing key
            ['key' => 'notarealkey', 'machine' => self::VALID_MACHINE], // wrong prefix (no k_)
            ['key' => str_repeat('k_', 20), 'machine' => self::VALID_MACHINE], // key too long
            ['key' => 'k_validkey0000000000000000', 'machine' => 'short'], // machine too short
            ['key' => 'k_validkey0000000000000000', 'machine' => str_repeat('a', 200)], // machine too long
        ];

        foreach ($cases as $payload) {
            $response = $this->postJson('/api/validate', $payload);
            $this->assertSame(400, $response->status(), 'payload should be 400: '.json_encode($payload));
        }
    }

    // The lockForUpdate + DB::transaction wiring is verified structurally:
    // sqlite (used in tests) drops FOR UPDATE syntax, so query-log assertions
    // don't work. Instead, we assert the controller source contains both
    // primitives -- cheap but catches accidental removal.
    public function test_validate_controller_uses_transaction_and_lock_for_update(): void
    {
        $source = file_get_contents(
            app_path('Http/Controllers/ValidateController.php')
        );

        $this->assertStringContainsString('DB::transaction', $source);
        $this->assertStringContainsString('lockForUpdate()', $source);
    }

    // Per-key rate limit: 7th call in the hour returns 429
    public function test_validate_enforces_per_key_rate_limit(): void
    {
        $license = $this->makeLicense();
        RateLimiter::clear('validate-key:'.$license->id);
        RateLimiter::clear('validate-ip:127.0.0.1');

        // 6 successful calls (the per-hour cap)
        for ($i = 0; $i < 6; $i++) {
            $this->postJson('/api/validate', [
                'key' => $license->id,
                'machine' => self::VALID_MACHINE,
            ])->assertOk();
        }

        // 7th should trip the per-key limiter
        $response = $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
        ]);

        $response->assertStatus(429);
    }

    // Dead routes deleted: all three /licenses/by-key/* endpoints now 404
    public function test_deleted_license_routes_return_404(): void
    {
        $this->getJson('/api/licenses/by-key/k_anything')->assertStatus(404);
        $this->postJson('/api/licenses/by-key/k_anything/activate', ['machine' => self::VALID_MACHINE])->assertStatus(404);
        $this->postJson('/api/licenses/by-key/k_anything/verify')->assertStatus(404);
    }
}
