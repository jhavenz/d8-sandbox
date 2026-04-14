<?php

namespace Tests\Feature;

use App\Models\License;
use App\Models\User;
use App\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class AuthRegisterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Clear throttle state between tests so the limiter doesn't bleed through.
        RateLimiter::clear('api:127.0.0.1');
    }

    // ---- Case 3: new user ----

    public function test_register_creates_user_free_license_and_sends_verification(): void
    {
        Notification::fake();

        $response = $this->fromTrustedOrigin()->postJson('/api/auth/register', [
            'email' => 'new@example.com',
        ]);

        $response->assertStatus(201)->assertJson(['status' => 'created']);

        $user = User::where('email', 'new@example.com')->first();
        $this->assertNotNull($user);
        $this->assertNull($user->email_verified_at);
        $this->assertNull($user->password);
        $this->assertNull($user->password_set_at);
        $this->assertNotEmpty($user->referral_code);

        // Free license must be provisioned immediately.
        $this->assertDatabaseHas('licenses', [
            'user_id' => $user->id,
            'tier' => 'free',
        ]);

        // Verification email must be queued.
        Notification::assertSentTo(
            $user,
            VerifyEmail::class
        );
    }

    // ---- Case 1: user exists, email already verified ----

    public function test_register_returns_exists_when_email_already_verified(): void
    {
        Notification::fake();

        User::create([
            'email' => 'existing@example.com',
            'name' => 'Existing',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);

        $response = $this->fromTrustedOrigin()->postJson('/api/auth/register', [
            'email' => 'existing@example.com',
        ]);

        $response->assertOk()->assertJson(['status' => 'exists']);

        // No notification should be sent for an already-verified user.
        Notification::assertNothingSent();
    }

    // ---- Case 2: user exists, email NOT yet verified ----

    public function test_register_resends_verification_for_unverified_user(): void
    {
        Notification::fake();

        $user = User::create([
            'email' => 'pending@example.com',
            'name' => '',
            'password' => null,
            'password_set_at' => null,
            'email_verified_at' => null,
        ]);

        $response = $this->fromTrustedOrigin()->postJson('/api/auth/register', [
            'email' => 'pending@example.com',
        ]);

        $response->assertOk()->assertJson(['status' => 'pending']);

        // Verification email must be re-sent.
        Notification::assertSentTo(
            $user,
            VerifyEmail::class
        );

        // No duplicate user rows.
        $this->assertSame(1, User::where('email', 'pending@example.com')->count());
    }

    // ---- Validation ----

    public function test_register_rejects_missing_email(): void
    {
        $response = $this->fromTrustedOrigin()->postJson('/api/auth/register', []);

        $response->assertStatus(422)->assertJsonFragment(['error' => 'The email field is required.']);
    }

    public function test_register_rejects_malformed_email(): void
    {
        $response = $this->fromTrustedOrigin()->postJson('/api/auth/register', [
            'email' => 'not-an-email',
        ]);

        $response->assertStatus(422)->assertJsonPath('error', fn ($v) => str_contains($v, 'email'));
    }

    // ---- Idempotency: registering the same brand-new email twice ----
    // Second call hits the "unverified existing user" path, returns pending.

    public function test_second_register_call_for_same_email_returns_pending(): void
    {
        Notification::fake();

        $this->fromTrustedOrigin()->postJson('/api/auth/register', ['email' => 'double@example.com'])
            ->assertStatus(201);

        $response = $this->fromTrustedOrigin()->postJson('/api/auth/register', ['email' => 'double@example.com']);

        $response->assertOk()->assertJson(['status' => 'pending']);

        // Still only one user.
        $this->assertSame(1, User::where('email', 'double@example.com')->count());
    }

    // ---- Throttle: 11th request in a minute returns 429 ----

    public function test_register_is_throttled_at_ten_requests_per_minute(): void
    {
        Notification::fake();

        // 10 successful calls (different emails to avoid "existing user" short-circuits).
        for ($i = 0; $i < 10; $i++) {
            $this->fromTrustedOrigin()->postJson('/api/auth/register', ['email' => "throttle{$i}@example.com"])
                ->assertStatus(201);
        }

        // 11th must be rate-limited.
        $response = $this->fromTrustedOrigin()->postJson('/api/auth/register', ['email' => 'throttle10@example.com']);

        $response->assertStatus(429);
    }
}
