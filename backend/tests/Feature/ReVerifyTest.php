<?php

namespace Tests\Feature;

use App\Models\License;
use App\Models\User;
use App\Services\EmailService;
use App\Services\LicenseService;
use App\Services\StripeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

/**
 * Coverage for Wave C:
 *  - POST /api/licenses/{id}/re-verify (by license ID)
 *  - POST /api/licenses/re-verify?session_id=... (by Stripe checkout session)
 *  - 48h expiry warning email: fires on first call, idempotent on repeat
 *  - expiry_warning_sent_at cleared on subscription renewal
 */
class ReVerifyTest extends TestCase
{
    use RefreshDatabase;

    private const VALID_MACHINE = 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789';

    private function makeUser(string $email = ''): User
    {
        return User::create([
            'email' => $email ?: 're-verify-'.uniqid().'@example.com',
            'name' => 'ReVerify Test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
    }

    private function makeLicense(User $user, array $overrides = []): License
    {
        return License::create(array_merge([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_subscription_id' => 'sub_reverify_'.uniqid(),
            'stripe_customer_id' => 'cus_reverify',
            'expires_at' => now()->addYear(),
        ], $overrides));
    }

    // =========================================================================
    // POST /api/licenses/{license}/re-verify — by license ID
    // =========================================================================

    public function test_re_verify_by_license_id_returns_status_for_active_license(): void
    {
        $user = $this->makeUser();
        $license = $this->makeLicense($user);

        $response = $this->actingAs($user)
            ->withHeader('Origin', config('daemon8.site_url'))
            ->postJson("/api/licenses/{$license->id}/re-verify");

        $response->assertOk();
        $response->assertJsonStructure(['license_id', 'status', 'days_remaining', 'expires_at']);
        $response->assertJsonFragment([
            'license_id' => $license->id,
            'status' => 'active',
            'days_remaining' => null,
        ]);
    }

    public function test_re_verify_by_license_id_returns_expiring_status(): void
    {
        $user = $this->makeUser();
        $license = $this->makeLicense($user, [
            'cancelled_at' => now(),
            'expires_at' => now()->addDays(3),
        ]);

        $response = $this->actingAs($user)
            ->withHeader('Origin', config('daemon8.site_url'))
            ->postJson("/api/licenses/{$license->id}/re-verify");

        $response->assertOk();
        $response->assertJsonFragment(['status' => 'expiring']);
        $this->assertGreaterThan(0, $response->json('days_remaining'));
    }

    public function test_re_verify_by_license_id_rejects_other_users_license(): void
    {
        $owner = $this->makeUser();
        $attacker = $this->makeUser();
        $license = $this->makeLicense($owner);

        $response = $this->actingAs($attacker)
            ->withHeader('Origin', config('daemon8.site_url'))
            ->postJson("/api/licenses/{$license->id}/re-verify");

        $response->assertForbidden();
    }

    public function test_re_verify_by_license_id_requires_auth(): void
    {
        $user = $this->makeUser();
        $license = $this->makeLicense($user);

        $response = $this->postJson("/api/licenses/{$license->id}/re-verify");

        $response->assertUnauthorized();
    }

    // =========================================================================
    // POST /api/licenses/re-verify?session_id=... — by Stripe checkout session
    // =========================================================================

    public function test_re_verify_by_session_id_resolves_license_from_stripe_session(): void
    {
        $user = $this->makeUser();
        $license = $this->makeLicense($user, [
            'stripe_subscription_id' => 'sub_session_resolve',
        ]);

        // Mock StripeService::retrieveCheckoutSession to return a session object
        // with the known subscription ID (avoids a live Stripe API call).
        $this->partialMock(StripeService::class, function ($mock) {
            $session = new \stdClass;
            $session->subscription = 'sub_session_resolve';
            $mock->shouldReceive('retrieveCheckoutSession')->once()->andReturn($session);
        });

        $response = $this->actingAs($user)
            ->withHeader('Origin', config('daemon8.site_url'))
            ->postJson('/api/licenses/re-verify?session_id=cs_test_abc');

        $response->assertOk();
        $response->assertJsonFragment([
            'license_id' => $license->id,
            'status' => 'active',
        ]);
    }

    public function test_re_verify_by_session_id_returns_404_when_license_not_yet_created(): void
    {
        // Simulates the race where the redirect arrives before the webhook fires.
        $user = $this->makeUser();

        $this->partialMock(StripeService::class, function ($mock) {
            $session = new \stdClass;
            $session->subscription = 'sub_not_yet_created';
            $mock->shouldReceive('retrieveCheckoutSession')->once()->andReturn($session);
        });

        $response = $this->actingAs($user)
            ->withHeader('Origin', config('daemon8.site_url'))
            ->postJson('/api/licenses/re-verify?session_id=cs_test_race');

        $response->assertNotFound();
    }

    public function test_re_verify_by_session_id_returns_400_for_invalid_session_id(): void
    {
        $user = $this->makeUser();

        $response = $this->actingAs($user)
            ->withHeader('Origin', config('daemon8.site_url'))
            ->postJson('/api/licenses/re-verify?session_id=not_a_session_id');

        $response->assertStatus(400);
    }

    public function test_re_verify_by_session_id_returns_404_when_stripe_call_fails(): void
    {
        $user = $this->makeUser();

        $this->partialMock(StripeService::class, function ($mock) {
            $mock->shouldReceive('retrieveCheckoutSession')
                ->andThrow(new \RuntimeException('stripe error'));
        });

        $response = $this->actingAs($user)
            ->withHeader('Origin', config('daemon8.site_url'))
            ->postJson('/api/licenses/re-verify?session_id=cs_test_bad');

        $response->assertNotFound();
    }

    // =========================================================================
    // 48-hour expiry warning email
    // =========================================================================

    public function test_expiry_warning_fires_once_when_expiring_within_48h(): void
    {
        // expiry_warning_sent_at null, status=expiring, days_remaining=2 → fires
        $emailService = $this->partialMock(EmailService::class, function ($mock) {
            $mock->shouldReceive('sendExpiryWarning')->once();
        });

        $user = User::create([
            'email' => 'warn-48h@example.com',
            'name' => 'Warn Test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_subscription_id' => 'sub_warn_48h',
            'stripe_customer_id' => 'cus_warn',
            'cancelled_at' => now()->subHour(),  // cancel_at_period_end path
            'expires_at' => now()->addHours(47), // ceil(47/24)=2 days → ≤ 2 → fires
            'expiry_warning_sent_at' => null,
        ]);
        RateLimiter::clear('validate-key:'.$license->id);
        RateLimiter::clear('validate-ip:127.0.0.1');

        $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
        ])->assertOk();

        $license->refresh();
        $this->assertNotNull($license->expiry_warning_sent_at);
    }

    public function test_expiry_warning_does_not_fire_when_already_sent(): void
    {
        // expiry_warning_sent_at already set → idempotency guard prevents re-send
        $emailService = $this->partialMock(EmailService::class, function ($mock) {
            $mock->shouldReceive('sendExpiryWarning')->never();
        });

        $user = User::create([
            'email' => 'warn-idem@example.com',
            'name' => 'Warn Idem',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $sentAt = now()->subHour();
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_subscription_id' => 'sub_warn_idem',
            'stripe_customer_id' => 'cus_warn_idem',
            'cancelled_at' => now()->subHour(),
            'expires_at' => now()->addHours(36),
            'expiry_warning_sent_at' => $sentAt, // already sent
        ]);
        RateLimiter::clear('validate-key:'.$license->id);
        RateLimiter::clear('validate-ip:127.0.0.1');

        $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
        ])->assertOk();

        $license->refresh();
        // Timestamp must not change — guard holds
        $this->assertTrue(
            $license->expiry_warning_sent_at->diffInSeconds($sentAt, true) < 2,
            'expiry_warning_sent_at must not be overwritten on a repeat verify call'
        );
    }

    public function test_expiry_warning_does_not_fire_when_more_than_48h_remain(): void
    {
        // days_remaining=3 (>2) → should not fire
        $this->partialMock(EmailService::class, function ($mock) {
            $mock->shouldReceive('sendExpiryWarning')->never();
        });

        $user = User::create([
            'email' => 'warn-far@example.com',
            'name' => 'Warn Far',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_subscription_id' => 'sub_warn_far',
            'stripe_customer_id' => 'cus_warn_far',
            'cancelled_at' => now()->subHour(),
            'expires_at' => now()->addHours(73), // ceil(73/24)=4 days → >2 → no fire
            'expiry_warning_sent_at' => null,
        ]);
        RateLimiter::clear('validate-key:'.$license->id);
        RateLimiter::clear('validate-ip:127.0.0.1');

        $this->postJson('/api/validate', [
            'key' => $license->id,
            'machine' => self::VALID_MACHINE,
        ])->assertOk();

        $license->refresh();
        $this->assertNull($license->expiry_warning_sent_at);
    }

    public function test_expiry_warning_flag_clears_on_subscription_renewal(): void
    {
        // invoice.paid (subscription_cycle) → extend() → expiry_warning_sent_at cleared
        $user = $this->makeUser();
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_renewal',
            'stripe_subscription_id' => 'sub_renewal',
            'expires_at' => now()->addDays(30),
            'expiry_warning_sent_at' => now()->subHour(), // warning was already sent
        ]);

        $this->assertNotNull($license->expiry_warning_sent_at);

        // Fire invoice.paid (subscription_cycle) via the signed webhook endpoint
        $event = [
            'id' => 'evt_renewal_clear_'.uniqid(),
            'type' => 'invoice.paid',
            'data' => [
                'object' => [
                    'id' => 'in_renewal_clear',
                    'object' => 'invoice',
                    'billing_reason' => 'subscription_cycle',
                    'subscription' => 'sub_renewal',
                ],
            ],
        ];

        $payload = json_encode($event);
        $timestamp = time();
        $secret = config('services.stripe.webhook_secret');
        $sig = hash_hmac('sha256', $timestamp.'.'.$payload, $secret);

        $this->call('POST', '/api/stripe/webhook', [], [], [], [
            'HTTP_STRIPE_SIGNATURE' => "t={$timestamp},v1={$sig}",
            'CONTENT_TYPE' => 'application/json',
        ], $payload)->assertOk();

        $license->refresh();
        $this->assertNull($license->expiry_warning_sent_at, 'renewal must clear expiry_warning_sent_at');
    }
}
