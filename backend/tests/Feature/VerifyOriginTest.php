<?php

namespace Tests\Feature;

use App\Models\License;
use App\Models\User;
use App\Services\LicenseService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VerifyOriginTest extends TestCase
{
    use RefreshDatabase;

    private const SITE = 'http://localhost:3001';

    private const VALID_MACHINE = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

    private function makeAuthedUser(): User
    {
        return User::create([
            'email' => 'vo-'.uniqid().'@example.com',
            'name' => 'Test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
    }

    private function makeLicense(User $user): License
    {
        return License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addYear(),
            'machine_id' => self::VALID_MACHINE,
            'activated_at' => now(),
        ]);
    }

    // ---- Happy path: matching Origin lets mutating requests through ----

    public function test_deactivate_with_matching_origin_succeeds(): void
    {
        $user = $this->makeAuthedUser();
        $license = $this->makeLicense($user);

        $response = $this->actingAs($user)
            ->withHeaders(['Origin' => self::SITE])
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertOk();
    }

    // ---- Cross-site: mismatched Origin rejected with 403 ----

    public function test_deactivate_with_mismatched_origin_is_rejected(): void
    {
        $user = $this->makeAuthedUser();
        $license = $this->makeLicense($user);

        $response = $this->actingAs($user)
            ->withHeaders(['Origin' => 'https://evil.example.com'])
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertStatus(403);
        $response->assertJson(['error' => 'cross-origin request rejected']);
    }

    public function test_password_change_with_mismatched_origin_is_rejected(): void
    {
        $user = $this->makeAuthedUser();

        $response = $this->actingAs($user)
            ->withHeaders(['Origin' => 'https://evil.example.com'])
            ->postJson('/api/auth/password', [
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ]);

        $response->assertStatus(403);
    }

    public function test_logout_with_mismatched_origin_is_rejected(): void
    {
        $user = $this->makeAuthedUser();

        $response = $this->actingAs($user)
            ->withHeaders(['Origin' => 'https://evil.example.com'])
            ->postJson('/api/auth/logout');

        $response->assertStatus(403);
    }

    public function test_stripe_checkout_with_mismatched_origin_is_rejected(): void
    {
        $user = $this->makeAuthedUser();

        $response = $this->actingAs($user)
            ->withHeaders(['Origin' => 'https://evil.example.com'])
            ->postJson('/api/stripe/checkout');

        $response->assertStatus(403);
    }

    // ---- Missing Origin: fall back to Referer ----

    public function test_missing_origin_but_matching_referer_is_accepted(): void
    {
        $user = $this->makeAuthedUser();
        $license = $this->makeLicense($user);

        $response = $this->actingAs($user)
            ->withHeaders([
                'Origin' => null,
                'Referer' => self::SITE.'/dashboard',
            ])
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertOk();
    }

    public function test_missing_origin_with_mismatched_referer_is_rejected(): void
    {
        $user = $this->makeAuthedUser();
        $license = $this->makeLicense($user);

        $response = $this->actingAs($user)
            ->withHeaders([
                'Origin' => null,
                'Referer' => 'https://evil.example.com/attack',
            ])
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertStatus(403);
    }

    public function test_missing_both_origin_and_referer_is_rejected(): void
    {
        $user = $this->makeAuthedUser();
        $license = $this->makeLicense($user);

        $response = $this->actingAs($user)
            ->withHeaders(['Origin' => null])
            ->postJson("/api/licenses/{$license->id}/deactivate");

        $response->assertStatus(403);
    }

    // ---- GET requests are not enforced ----

    public function test_get_requests_are_not_origin_checked(): void
    {
        $user = $this->makeAuthedUser();

        $response = $this->actingAs($user)
            ->withHeaders(['Origin' => 'https://evil.example.com'])
            ->getJson('/api/user');

        $response->assertOk();
    }

    public function test_licenses_index_with_mismatched_origin_still_readable(): void
    {
        $user = $this->makeAuthedUser();
        $this->makeLicense($user);

        $response = $this->actingAs($user)
            ->withHeaders(['Origin' => 'https://evil.example.com'])
            ->getJson('/api/licenses');

        $response->assertOk();
    }

    // ---- Daemon /validate is NOT origin-checked ----

    public function test_validate_accepts_request_with_no_origin(): void
    {
        $user = $this->makeAuthedUser();
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addYear(),
        ]);

        $response = $this->withHeaders(['Origin' => null])
            ->postJson('/api/validate', [
                'key' => $license->id,
                'machine' => self::VALID_MACHINE,
            ]);

        $response->assertOk();
    }

    public function test_validate_accepts_request_from_any_origin(): void
    {
        $user = $this->makeAuthedUser();
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addYear(),
        ]);

        // The daemon is not a browser; any Origin (or none) is fine here.
        // License key knowledge + machine binding is the daemon's auth.
        $response = $this->withHeaders(['Origin' => 'https://anywhere.example.com'])
            ->postJson('/api/validate', [
                'key' => $license->id,
                'machine' => self::VALID_MACHINE,
            ]);

        $response->assertOk();
    }

    // ---- Login CSRF: forged login POST is rejected ----

    public function test_login_with_mismatched_origin_is_rejected(): void
    {
        User::create([
            'email' => 'login-test@example.com',
            'name' => 'Test',
            'password' => bcrypt('correct-password'),
            'password_set_at' => now(),
            'email_verified_at' => now(),
        ]);

        $response = $this->withHeaders(['Origin' => 'https://evil.example.com'])
            ->postJson('/api/auth/login', [
                'email' => 'login-test@example.com',
                'password' => 'correct-password',
            ]);

        $response->assertStatus(403);
    }

    // ---- Waitlist signup CSRF: forced signup rejected ----

    public function test_waitlist_signup_with_mismatched_origin_is_rejected(): void
    {
        $response = $this->withHeaders(['Origin' => 'https://evil.example.com'])
            ->postJson('/api/waitlist', [
                'email' => 'csrf-target@example.com',
                'platform' => 'linux',
                'token' => str_repeat('a', 32),
            ]);

        $response->assertStatus(403);
    }

    // ---- Stripe webhook is NOT origin-checked (Stripe signature is the gate) ----

    public function test_stripe_webhook_rejects_on_bad_signature_not_origin(): void
    {
        // No Origin and no Stripe signature -- should fail on signature, not origin
        $response = $this->withHeaders(['Origin' => null])
            ->postJson('/api/stripe/webhook', ['type' => 'test.event']);

        // 400 = missing signature (expected path), not 403 = origin rejected
        $response->assertStatus(400);
        $response->assertJson(['error' => 'missing signature']);
    }
}
