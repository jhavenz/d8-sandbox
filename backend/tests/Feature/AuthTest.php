<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    // E1: OAuth signup creates verified user with temp password
    public function test_oauth_user_is_verified_with_temp_password(): void
    {
        $user = User::create([
            'email' => 'test@example.com',
            'name' => 'Test',
            'password' => bcrypt('temppass'),
            'email_verified_at' => now(),
            // password_set_at is null — simulates OAuth auto-creation
        ]);

        $this->assertNotNull($user->email_verified_at);
        $this->assertTrue($user->hasVerifiedEmail());
        $this->assertFalse($user->hasPassword());
        $this->assertNotNull($user->password);
    }

    // E3: Verify email with valid hash redirects to dashboard
    public function test_verify_email_with_valid_hash(): void
    {
        $user = User::create([
            'email' => 'unverified@example.com',
            'name' => 'Unverified',
            'password' => bcrypt('password123'),
        ]);

        $url = URL::signedRoute('verification.verify', [
            'id' => $user->id,
            'hash' => sha1($user->email),
        ]);

        $response = $this->actingAs($user)->get($url);

        $response->assertRedirect(config('daemon8.site_url').'/dashboard?verify=success');

        $user->refresh();
        $this->assertTrue($user->hasVerifiedEmail());
    }

    // E4: Verify email with invalid hash redirects with error
    public function test_verify_email_with_invalid_hash(): void
    {
        $user = User::create([
            'email' => 'test@example.com',
            'name' => 'Test',
            'password' => bcrypt('password123'),
        ]);

        $url = URL::signedRoute('verification.verify', [
            'id' => $user->id,
            'hash' => 'invalidhash',
        ]);

        $response = $this->actingAs($user)->get($url);

        $response->assertRedirect(config('daemon8.site_url').'/dashboard?verify=invalid');
    }

    // E5: Stripe checkout rejects unverified user
    public function test_stripe_checkout_rejects_unverified(): void
    {
        $user = User::create([
            'email' => 'unverified@example.com',
            'name' => 'Unverified',
            'password' => bcrypt('password123'),
        ]);

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson('/api/stripe/checkout');

        $response->assertStatus(403);
    }

    // E6: Stripe checkout allows verified user (will fail at Stripe API level but pass auth)
    public function test_stripe_checkout_allows_verified(): void
    {
        $user = User::create([
            'email' => 'verified@example.com',
            'name' => 'Verified',
            'password' => bcrypt('password123'),
            'email_verified_at' => now(),
        ]);

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson('/api/stripe/checkout');

        // Gets past verified middleware — not a 403
        $this->assertNotEquals(403, $response->status());
    }

    // E7: setPassword first-time (no current_password needed)
    public function test_set_password_first_time(): void
    {
        $user = User::create([
            'email' => 'test@example.com',
            'name' => 'Test',
            'password' => bcrypt('temporarypass'),
            'email_verified_at' => now(),
        ]);

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson('/api/auth/password', [
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ]);

        $response->assertOk()
            ->assertJson(['ok' => true]);

        $user->refresh();
        $this->assertNotNull($user->password_set_at);
        $this->assertTrue($user->hasPassword());
    }

    // E8: setPassword requires current_password when already set
    public function test_set_password_requires_current_when_already_set(): void
    {
        $user = User::create([
            'email' => 'test@example.com',
            'name' => 'Test',
            'password' => bcrypt('existingpass'),
            'password_set_at' => now(),
            'email_verified_at' => now(),
        ]);

        // Without current_password should fail
        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson('/api/auth/password', [
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ]);

        $response->assertStatus(422);

        // With correct current_password should succeed
        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson('/api/auth/password', [
                'current_password' => 'existingpass',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ]);

        $response->assertOk();
    }

    // E2: Resend verification rate-limits
    public function test_resend_verification_rate_limited(): void
    {
        $user = User::create([
            'email' => 'test@example.com',
            'name' => 'Test',
            'password' => bcrypt('password123'),
            // email_verified_at is null — unverified so resend works
        ]);

        // First 6 should succeed (throttle:6,1)
        for ($i = 0; $i < 6; $i++) {
            $this->fromTrustedOrigin()->actingAs($user)
                ->postJson('/api/auth/verify-email/resend')
                ->assertOk();
        }

        // 7th should be rate limited
        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson('/api/auth/verify-email/resend');

        $response->assertStatus(429);
    }
}
