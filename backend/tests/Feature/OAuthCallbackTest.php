<?php

namespace Tests\Feature;

use App\Models\License;
use App\Models\User;
use App\Models\UserProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Laravel\Socialite\Contracts\User as SocialiteUserContract;
use Laravel\Socialite\Facades\Socialite;
use Mockery;
use Tests\TestCase;

class OAuthCallbackTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    private function fakeSocialUser(string $email, string $providerId, ?string $name = 'Test User'): void
    {
        $socialUser = Mockery::mock(SocialiteUserContract::class);
        $socialUser->shouldReceive('getEmail')->andReturn($email);
        $socialUser->shouldReceive('getId')->andReturn($providerId);
        $socialUser->shouldReceive('getName')->andReturn($name);
        $socialUser->shouldReceive('getAvatar')->andReturn('https://example.com/avatar.png');

        $driver = Mockery::mock();
        $driver->shouldReceive('stateless')->andReturnSelf();
        $driver->shouldReceive('user')->andReturn($socialUser);

        Socialite::shouldReceive('driver')->andReturn($driver);
    }

    // ---- New user branch: creates user and provider atomically; no license (v2 Free model) ----

    public function test_new_user_callback_creates_user_and_provider_atomically(): void
    {
        $this->fakeSocialUser('new-user@example.com', 'google-abc-123');

        $response = $this->get('/api/auth/callback/google');

        $response->assertRedirect(config('daemon8.site_url').'/dashboard');

        $user = User::where('email', 'new-user@example.com')->first();
        $this->assertNotNull($user);
        $this->assertTrue($user->hasVerifiedEmail());

        $this->assertDatabaseHas('user_providers', [
            'provider' => 'google',
            'provider_id' => 'google-abc-123',
            'user_id' => $user->id,
        ]);

        // Free license is created on first OAuth signup (email is pre-verified).
        $this->assertDatabaseHas('licenses', [
            'user_id' => $user->id,
            'tier' => 'free',
        ]);
        $freeLicense = License::where('user_id', $user->id)->first();
        $this->assertStringStartsWith('f_', $freeLicense->id);
        $this->assertNull($freeLicense->expires_at);

        $this->assertTrue(Auth::check());
        $this->assertSame($user->id, Auth::id());
    }

    // ---- Existing user, new provider branch ----

    public function test_existing_user_with_new_provider_links_without_creating_duplicate_license(): void
    {
        $user = User::create([
            'email' => 'linker@example.com',
            'name' => 'Linker',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);

        // They already have a Google provider + an existing Pro license
        UserProvider::create([
            'user_id' => $user->id,
            'provider' => 'google',
            'provider_id' => 'google-xyz',
        ]);
        License::create([
            'id' => 'k_existingtrialforlinkeruser',
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addDays(365),
        ]);

        // Now they sign in with GitHub (new provider, same email)
        $this->fakeSocialUser('linker@example.com', 'github-456');

        $response = $this->get('/api/auth/callback/github');

        $response->assertRedirect(config('daemon8.site_url').'/dashboard');

        // Both providers now linked to the same user
        $this->assertDatabaseHas('user_providers', [
            'user_id' => $user->id,
            'provider' => 'google',
        ]);
        $this->assertDatabaseHas('user_providers', [
            'user_id' => $user->id,
            'provider' => 'github',
            'provider_id' => 'github-456',
        ]);

        // Only one user, only one license (no duplicate free license)
        $this->assertSame(1, User::where('email', 'linker@example.com')->count());
        $this->assertSame(1, License::where('user_id', $user->id)->count());
    }

    // ---- Existing provider branch: just logs the user in ----

    public function test_existing_provider_logs_user_in_without_creating_anything(): void
    {
        $user = User::create([
            'email' => 'returning@example.com',
            'name' => 'Returning',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);

        UserProvider::create([
            'user_id' => $user->id,
            'provider' => 'google',
            'provider_id' => 'google-returning',
        ]);

        $this->fakeSocialUser('returning@example.com', 'google-returning');

        $response = $this->get('/api/auth/callback/google');

        $response->assertRedirect(config('daemon8.site_url').'/dashboard');

        // No new records created
        $this->assertSame(1, User::count());
        $this->assertSame(1, UserProvider::count());
        $this->assertSame(0, License::count());

        $this->assertSame($user->id, Auth::id());
    }

    // ---- Session regeneration: session ID changes after OAuth login ----

    public function test_session_id_is_regenerated_on_oauth_login(): void
    {
        $this->fakeSocialUser('fix@example.com', 'google-fix');

        // Start a session so we have a baseline ID
        $this->startSession();
        $initialSessionId = session()->getId();

        $this->get('/api/auth/callback/google');

        $newSessionId = session()->getId();

        $this->assertNotSame(
            $initialSessionId,
            $newSessionId,
            'Session ID must change after OAuth login to defeat session fixation'
        );
    }

    // ---- Transaction rollback: if provider-row creation fails, no orphan user persists ----

    public function test_rollback_on_provider_failure_leaves_no_orphan_user(): void
    {
        $this->fakeSocialUser('rollback@example.com', 'google-rollback');

        // Sabotage the user_providers table so UserProvider::createOrFirst throws.
        // The DB::transaction around the new-user branch must roll back the
        // user row so we don't create a half-linked account.
        DB::statement('DROP TABLE user_providers');

        try {
            $this->get('/api/auth/callback/google');
        } catch (\Throwable) {
            // Expected -- the transaction bubbles up the SQL error
        }

        // User row must NOT exist (transaction rolled back)
        $this->assertSame(0, User::where('email', 'rollback@example.com')->count());
    }

    // ---- Race recovery: pre-existing user row with target email ----

    // NOTE: On SQLite (the test driver) this test passes regardless of the
    // savepoint fix, because SQLite doesn't abort the enclosing transaction
    // on a unique-violation the way Postgres does. The test proves the
    // CORRECT behavior (recover onto the winning row, do not double-create
    // a free license) but only fully exercises the Postgres-specific failure mode
    // when run against Postgres.
    public function test_callback_recovers_when_user_email_already_exists_mid_transaction(): void
    {
        $existing = User::create([
            'email' => 'race-existing@example.com',
            'name' => 'Pre-existing',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);

        $this->fakeSocialUser('race-existing@example.com', 'google-new-provider-id');

        $response = $this->get('/api/auth/callback/google');

        $response->assertRedirect(config('daemon8.site_url').'/dashboard');

        // Exactly one user row for that email -- the pre-existing one.
        $this->assertSame(1, User::where('email', 'race-existing@example.com')->count());

        // New provider row linked to the pre-existing user.
        $this->assertDatabaseHas('user_providers', [
            'user_id' => $existing->id,
            'provider' => 'google',
            'provider_id' => 'google-new-provider-id',
        ]);

        // No new free license was created for the pre-existing user
        // (they may or may not have one already, but the recovery path
        // must not auto-create one).
        $this->assertSame(0, License::where('user_id', $existing->id)->count());
    }

    // ---- Race recovery: second call with same (provider, provider_id) ----

    public function test_same_provider_pair_twice_does_not_500(): void
    {
        $this->fakeSocialUser('race@example.com', 'google-race');

        // First call creates everything
        $this->get('/api/auth/callback/google')
            ->assertRedirect(config('daemon8.site_url').'/dashboard');

        $this->assertSame(1, User::count());

        // Second call (simulating a replay / retry) should reuse the same
        // user via the existing-provider branch and redirect cleanly.
        // Need to re-fake socialite because the mock was consumed once.
        Mockery::close();
        $this->fakeSocialUser('race@example.com', 'google-race');

        $response = $this->get('/api/auth/callback/google');
        $response->assertRedirect(config('daemon8.site_url').'/dashboard');

        // Still only one user, one provider; one free license from the first signup
        $this->assertSame(1, User::count());
        $this->assertSame(1, UserProvider::count());
        $this->assertSame(1, License::count());
    }
}
