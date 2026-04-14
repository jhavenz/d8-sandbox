<?php

namespace Tests\Feature;

use App\Models\License;
use App\Models\User;
use App\Services\LicenseService;
use App\Services\StripeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Stripe\Exception\ApiConnectionException;
use Tests\TestCase;

/**
 * Coverage for POST /api/licenses/{license}/remove.
 *
 * All tests partial-mock StripeService so the thin wrappers
 * (decrementSubscriptionQuantity / scheduleSubscriptionCancelAtPeriodEnd)
 * are intercepted and no real Stripe API call is made.
 */
class LicenseRemoveTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(?string $email = null): User
    {
        return User::create([
            'email' => $email ?? 'rem-'.uniqid().'@example.com',
            'name' => 'Remove Test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
    }

    private function makePaidLicense(User $user, string $subscriptionId, array $overrides = []): License
    {
        return License::create(array_merge([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_test',
            'stripe_subscription_id' => $subscriptionId,
            'expires_at' => now()->addYear(),
        ], $overrides));
    }

    private function makeFreeLicense(User $user): License
    {
        return License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => now()->addDays(7),
        ]);
    }

    public function test_remove_license_marks_cancelled_at_and_decrements_stripe_quantity(): void
    {
        $user = $this->makeUser();
        $target = $this->makePaidLicense($user, 'sub_test');
        $other = $this->makePaidLicense($user, 'sub_test');

        $this->partialMock(StripeService::class, function ($mock) {
            $mock->shouldReceive('decrementSubscriptionQuantity')
                ->once()
                ->with('sub_test', 1);
            $mock->shouldNotReceive('scheduleSubscriptionCancelAtPeriodEnd');
        });

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$target->id}/remove");

        $response->assertOk();
        $response->assertJson(['ok' => true]);
        $this->assertNotNull($response->json('cancelled_at'));
        $this->assertNotNull($response->json('expires_at'));

        $target->refresh();
        $other->refresh();
        $this->assertNotNull($target->cancelled_at);
        $this->assertNull($other->cancelled_at);
    }

    public function test_remove_last_license_triggers_full_subscription_cancel(): void
    {
        $user = $this->makeUser();
        $license = $this->makePaidLicense($user, 'sub_solo');

        $this->partialMock(StripeService::class, function ($mock) {
            $mock->shouldReceive('scheduleSubscriptionCancelAtPeriodEnd')
                ->once()
                ->with('sub_solo');
            $mock->shouldNotReceive('decrementSubscriptionQuantity');
        });

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$license->id}/remove");

        $response->assertOk();
        $license->refresh();
        $this->assertNotNull($license->cancelled_at);
    }

    public function test_remove_is_idempotent(): void
    {
        $user = $this->makeUser();
        $originalCancelledAt = now()->subHour();
        $license = $this->makePaidLicense($user, 'sub_idem', [
            'cancelled_at' => $originalCancelledAt,
        ]);

        $this->partialMock(StripeService::class, function ($mock) {
            $mock->shouldNotReceive('decrementSubscriptionQuantity');
            $mock->shouldNotReceive('scheduleSubscriptionCancelAtPeriodEnd');
        });

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$license->id}/remove");

        $response->assertOk();
        $license->refresh();
        $this->assertNotNull($license->cancelled_at);
        $this->assertEquals(
            $originalCancelledAt->timestamp,
            $license->cancelled_at->timestamp,
        );
    }

    public function test_cannot_remove_other_users_license(): void
    {
        $userA = $this->makeUser();
        $userB = $this->makeUser();
        $license = $this->makePaidLicense($userA, 'sub_other');

        $this->partialMock(StripeService::class, function ($mock) {
            $mock->shouldNotReceive('decrementSubscriptionQuantity');
            $mock->shouldNotReceive('scheduleSubscriptionCancelAtPeriodEnd');
        });

        $response = $this->fromTrustedOrigin()->actingAs($userB)
            ->postJson("/api/licenses/{$license->id}/remove");

        $response->assertStatus(403);
        $license->refresh();
        $this->assertNull($license->cancelled_at);
    }

    public function test_remove_requires_auth(): void
    {
        $user = $this->makeUser();
        $license = $this->makePaidLicense($user, 'sub_auth');

        $response = $this->fromTrustedOrigin()
            ->postJson("/api/licenses/{$license->id}/remove");

        $this->assertContains($response->status(), [401, 302]);
        $license->refresh();
        $this->assertNull($license->cancelled_at);
    }

    public function test_remove_requires_trusted_origin(): void
    {
        $user = $this->makeUser();
        $license = $this->makePaidLicense($user, 'sub_origin');

        $response = $this->actingAs($user)
            ->postJson("/api/licenses/{$license->id}/remove");

        $response->assertStatus(403);
        $license->refresh();
        $this->assertNull($license->cancelled_at);
    }

    public function test_remove_free_license_returns_422(): void
    {
        $user = $this->makeUser();
        $freeLicense = $this->makeFreeLicense($user);

        $this->partialMock(StripeService::class, function ($mock) {
            $mock->shouldNotReceive('decrementSubscriptionQuantity');
            $mock->shouldNotReceive('scheduleSubscriptionCancelAtPeriodEnd');
        });

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$freeLicense->id}/remove");

        $response->assertStatus(422);
        $this->assertStringContainsString('free', strtolower($response->json('error') ?? ''));
        $freeLicense->refresh();
        $this->assertNull($freeLicense->cancelled_at);
    }

    public function test_remove_handles_stripe_failure_with_502(): void
    {
        $user = $this->makeUser();
        // Two licenses so the decrement path is exercised (not the cancel-at-period-end path).
        $license = $this->makePaidLicense($user, 'sub_fail');
        $this->makePaidLicense($user, 'sub_fail');

        $this->partialMock(StripeService::class, function ($mock) {
            $mock->shouldReceive('decrementSubscriptionQuantity')
                ->once()
                ->andThrow(new ApiConnectionException('stripe unavailable'));
        });

        $response = $this->fromTrustedOrigin()->actingAs($user)
            ->postJson("/api/licenses/{$license->id}/remove");

        $response->assertStatus(502);
        $license->refresh();
        $this->assertNull($license->cancelled_at);
    }
}
