<?php

namespace Tests\Feature;

use App\Jobs\SendCancellationNoticeEmail;
use App\Jobs\SendPurchaseConfirmationEmail;
use App\Models\License;
use App\Models\ProcessedStripeEvent;
use App\Models\User;
use App\Services\LicenseService;
use App\Services\StripeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * End-to-end coverage of the Stripe webhook revenue path.
 *
 * Every test signs a payload with the real HMAC used by Stripe's SDK
 * and posts it to /api/stripe/webhook, so the full verification +
 * dedupe + transaction + handler path executes. No mocking of
 * StripeService::constructWebhookEvent.
 *
 * The Session::retrieve call inside handleCheckoutCompleted (used to
 * fetch line_items.quantity) is exercised only in its failure branch
 * here, because no live Stripe API key is configured in tests. The
 * handler's try/catch falls back to quantity=1, which is correct for
 * all single-license assertions below. Multi-license quantity flows
 * are covered by direct LicenseService tests elsewhere.
 */
class StripeWebhookTest extends TestCase
{
    use RefreshDatabase;

    private function signedPost(array $event): TestResponse
    {
        $payload = json_encode($event);
        $timestamp = time();
        $secret = config('services.stripe.webhook_secret');
        $signedPayload = $timestamp.'.'.$payload;
        $signature = hash_hmac('sha256', $signedPayload, $secret);
        $header = "t={$timestamp},v1={$signature}";

        // Pass the Stripe-Signature header through the server-vars array
        // rather than withHeaders(), otherwise the chained call() overrides
        // it and the middleware sees no signature header at all.
        return $this->call(
            'POST',
            '/api/stripe/webhook',
            [],
            [],
            [],
            [
                'HTTP_STRIPE_SIGNATURE' => $header,
                'CONTENT_TYPE' => 'application/json',
            ],
            $payload,
        );
    }

    private function makeUser(?string $email = null): User
    {
        return User::create([
            'email' => $email ?? 'stripe-'.uniqid().'@example.com',
            'name' => 'Stripe Test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
    }

    private function makeTrial(User $user, ?\DateTimeInterface $expiresAt = null): License
    {
        return License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'expires_at' => $expiresAt ?? now()->addDays(7),
        ]);
    }

    // =====================================================================
    // Security: signature verification
    // =====================================================================

    public function test_webhook_rejects_missing_signature(): void
    {
        $response = $this->postJson('/api/stripe/webhook', ['type' => 'test']);

        $response->assertStatus(400);
        $response->assertJson(['error' => 'missing signature']);
    }

    public function test_webhook_rejects_bad_signature(): void
    {
        $payload = json_encode(['type' => 'invoice.paid', 'id' => 'evt_bad']);
        $response = $this->call(
            'POST',
            '/api/stripe/webhook',
            [],
            [],
            [],
            [
                'HTTP_STRIPE_SIGNATURE' => 't=1,v1=totallybogussignature',
                'CONTENT_TYPE' => 'application/json',
            ],
            $payload,
        );

        $response->assertStatus(400);
        $response->assertJson(['error' => 'invalid signature']);
    }

    // =====================================================================
    // checkout.session.completed: v2 Free -> Pro (no existing license record)
    // =====================================================================

    public function test_checkout_completed_creates_new_license_for_free_user(): void
    {
        Queue::fake();

        // v2 Free user: has an account but zero license records.
        $user = $this->makeUser('free-user@example.com');
        $this->assertSame(0, License::where('user_id', $user->id)->count());

        $event = [
            'id' => 'evt_checkout_free_'.uniqid(),
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_free_'.uniqid(),
                    'object' => 'checkout.session',
                    'customer_email' => $user->email,
                    'customer' => 'cus_test_free',
                    'subscription' => 'sub_test_free',
                    'metadata' => [],
                ],
            ],
        ];

        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        // A brand-new license must have been created via createPaidLicense()
        $license = License::where('user_id', $user->id)->first();
        $this->assertNotNull($license, 'createPaidLicense() should create a license for a Free user');
        $this->assertSame('cus_test_free', $license->stripe_customer_id);
        $this->assertSame('sub_test_free', $license->stripe_subscription_id);
        $this->assertTrue(
            $license->expires_at->greaterThan(now()->addDays(360)),
            'new paid license should expire approximately one year from now'
        );

        Queue::assertPushed(
            SendPurchaseConfirmationEmail::class,
            fn ($job) => $job->email === $user->email
        );
    }

    // =====================================================================
    // checkout.session.completed: v1 upgrade paths (license-id metadata + email fallback)
    // =====================================================================

    public function test_checkout_completed_upgrades_existing_license_by_license_id(): void
    {
        Queue::fake();

        $user = $this->makeUser('checkout-byid@example.com');
        $trial = $this->makeTrial($user);
        $trialStart = $trial->expires_at;

        $event = [
            'id' => 'evt_checkout_byid_'.uniqid(),
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_byid_'.uniqid(),
                    'object' => 'checkout.session',
                    'customer_email' => $user->email,
                    'customer' => 'cus_test_byid',
                    'subscription' => 'sub_test_byid',
                    'metadata' => ['license_id' => $trial->id],
                ],
            ],
        ];

        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        $trial->refresh();
        $this->assertSame('cus_test_byid', $trial->stripe_customer_id);
        $this->assertSame('sub_test_byid', $trial->stripe_subscription_id);
        // Stacking math: old trial expiry + 1 year
        $this->assertTrue(
            $trial->expires_at->greaterThan($trialStart->copy()->addYear()->subMinute()),
            'expires_at should have stacked +1 year on top of the trial'
        );

        Queue::assertPushed(
            SendPurchaseConfirmationEmail::class,
            fn ($job) => $job->email === $user->email
        );
    }

    public function test_checkout_completed_with_stale_metadata_license_id_falls_back_to_email_path(): void
    {
        Queue::fake();

        $user = $this->makeUser('checkout-stale@example.com');
        $trial = $this->makeTrial($user);

        $event = [
            'id' => 'evt_checkout_stale_'.uniqid(),
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_stale_'.uniqid(),
                    'object' => 'checkout.session',
                    'customer_email' => $user->email,
                    'customer' => 'cus_test_stale',
                    'subscription' => 'sub_test_stale',
                    // metadata points at a license that no longer exists
                    'metadata' => ['license_id' => 'k_nonexistentkeyabcdefg'],
                ],
            ],
        ];

        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        // The handler should have fallen back to the email path and
        // upgraded the actually-existing trial license under that email.
        $trial->refresh();
        $this->assertSame('sub_test_stale', $trial->stripe_subscription_id);
        $this->assertSame('cus_test_stale', $trial->stripe_customer_id);
        $this->assertTrue(
            $trial->expires_at->greaterThan(now()->addDays(360)),
            'fallback path should have stacked +1 year onto the trial'
        );

        Queue::assertPushed(
            SendPurchaseConfirmationEmail::class,
            fn ($job) => $job->email === $user->email
        );
    }

    public function test_checkout_completed_upgrades_by_email_when_metadata_missing(): void
    {
        Queue::fake();

        $user = $this->makeUser('checkout-byemail@example.com');
        $trial = $this->makeTrial($user);

        $event = [
            'id' => 'evt_checkout_byemail_'.uniqid(),
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_byemail_'.uniqid(),
                    'object' => 'checkout.session',
                    'customer_email' => $user->email,
                    'customer' => 'cus_test_byemail',
                    'subscription' => 'sub_test_byemail',
                    'metadata' => [],
                ],
            ],
        ];

        $this->signedPost($event)->assertOk();

        $trial->refresh();
        $this->assertSame('sub_test_byemail', $trial->stripe_subscription_id);
        $this->assertSame('cus_test_byemail', $trial->stripe_customer_id);

        Queue::assertPushed(SendPurchaseConfirmationEmail::class);
    }

    public function test_checkout_completed_with_quantity_three_creates_three_licenses(): void
    {
        Queue::fake();

        // Partial-mock StripeService so retrieveCheckoutQuantity returns 3
        // while leaving constructWebhookEvent intact -- the signed payload
        // must still verify against the real webhook secret.
        $this->partialMock(
            StripeService::class,
            fn ($mock) => $mock->shouldReceive('retrieveCheckoutQuantity')->andReturn(3)
        );

        $user = $this->makeUser('multi-qty@example.com');
        $trial = $this->makeTrial($user);

        $event = [
            'id' => 'evt_checkout_multi_'.uniqid(),
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_multi_'.uniqid(),
                    'object' => 'checkout.session',
                    'customer_email' => $user->email,
                    'customer' => 'cus_multi_qty',
                    'subscription' => 'sub_multi_qty',
                    'metadata' => ['license_id' => $trial->id],
                ],
            ],
        ];

        $this->signedPost($event)->assertOk();

        // Exactly three licenses share the new subscription: the upgraded
        // trial plus two newly-created paid licenses.
        $this->assertSame(3, License::where('stripe_subscription_id', 'sub_multi_qty')->count());

        $subLicenses = License::where('stripe_subscription_id', 'sub_multi_qty')->get();
        foreach ($subLicenses as $lic) {
            $this->assertSame($user->id, $lic->user_id);
            $this->assertSame('cus_multi_qty', $lic->stripe_customer_id);
        }

        // Exactly one purchase confirmation email, regardless of quantity.
        Queue::assertPushed(SendPurchaseConfirmationEmail::class, 1);
    }

    // =====================================================================
    // invoice.paid: renewal stacking math + subscription_create skip
    // =====================================================================

    public function test_invoice_paid_subscription_cycle_extends_all_licenses_on_sub(): void
    {
        $user = $this->makeUser();
        // Two licenses sharing the same subscription (multi-license purchase)
        $oldExpiry = now()->addDays(30);
        $lic1 = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_multi',
            'stripe_subscription_id' => 'sub_multi',
            'expires_at' => $oldExpiry,
        ]);
        $lic2 = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_multi',
            'stripe_subscription_id' => 'sub_multi',
            'expires_at' => $oldExpiry,
        ]);

        $event = [
            'id' => 'evt_renewal_'.uniqid(),
            'type' => 'invoice.paid',
            'data' => [
                'object' => [
                    'id' => 'in_test_renewal',
                    'object' => 'invoice',
                    'billing_reason' => 'subscription_cycle',
                    'subscription' => 'sub_multi',
                ],
            ],
        ];

        $this->signedPost($event)->assertOk();

        $lic1->refresh();
        $lic2->refresh();

        // Stacking: both licenses should be approximately old_expiry + 1 year
        $expected = $oldExpiry->copy()->addYear();
        $this->assertTrue(
            $lic1->expires_at->diffInMinutes($expected, true) < 2,
            "lic1 expires_at ({$lic1->expires_at}) should be near {$expected}"
        );
        $this->assertTrue(
            $lic2->expires_at->diffInMinutes($expected, true) < 2,
            "lic2 expires_at ({$lic2->expires_at}) should be near {$expected}"
        );
    }

    public function test_invoice_paid_subscription_create_is_skipped(): void
    {
        $user = $this->makeUser();
        $originalExpiry = now()->addDays(365);
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_create',
            'stripe_subscription_id' => 'sub_create',
            'expires_at' => $originalExpiry,
        ]);

        $event = [
            'id' => 'evt_create_'.uniqid(),
            'type' => 'invoice.paid',
            'data' => [
                'object' => [
                    'id' => 'in_test_create',
                    'object' => 'invoice',
                    'billing_reason' => 'subscription_create',
                    'subscription' => 'sub_create',
                ],
            ],
        ];

        $this->signedPost($event)->assertOk();

        $license->refresh();
        // subscription_create is the first invoice that fires alongside
        // checkout.session.completed. If the handler extended on this
        // event, the expiry would double-stack. Assert unchanged.
        $this->assertTrue(
            $license->expires_at->diffInMinutes($originalExpiry, true) < 2,
            'subscription_create must not modify expires_at'
        );
    }

    // =====================================================================
    // customer.subscription.deleted: nullification + cancellation email
    // =====================================================================

    public function test_subscription_deleted_nullifies_all_licenses_and_sends_email(): void
    {
        Queue::fake();

        $user = $this->makeUser('canceller@example.com');
        $originalExpiry = now()->addDays(200);
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_cancel',
            'stripe_subscription_id' => 'sub_cancel',
            'expires_at' => $originalExpiry,
        ]);

        $event = [
            'id' => 'evt_cancel_'.uniqid(),
            'type' => 'customer.subscription.deleted',
            'data' => [
                'object' => [
                    'id' => 'sub_cancel',
                    'object' => 'subscription',
                ],
            ],
        ];

        $this->signedPost($event)->assertOk();

        $license->refresh();
        $this->assertNull($license->stripe_subscription_id);
        $this->assertNull($license->stripe_customer_id);
        // Critical: user retains access until expires_at
        $this->assertTrue(
            $license->expires_at->diffInMinutes($originalExpiry, true) < 2,
            'cancellation must NOT shorten expires_at -- customer paid through this date'
        );

        Queue::assertPushed(
            SendCancellationNoticeEmail::class,
            fn ($job) => $job->email === $user->email
                && $job->expiresAt === $license->expires_at->format('Y-m-d')
        );
    }

    // =====================================================================
    // Idempotency: replay detection
    // =====================================================================

    public function test_idempotent_replay_returns_200_and_does_not_double_extend(): void
    {
        $user = $this->makeUser();
        $oldExpiry = now()->addDays(30);
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_replay',
            'stripe_subscription_id' => 'sub_replay',
            'expires_at' => $oldExpiry,
        ]);

        $event = [
            'id' => 'evt_replay_'.uniqid(),
            'type' => 'invoice.paid',
            'data' => [
                'object' => [
                    'id' => 'in_replay',
                    'object' => 'invoice',
                    'billing_reason' => 'subscription_cycle',
                    'subscription' => 'sub_replay',
                ],
            ],
        ];

        // First delivery: processed normally, row inserted in processed_stripe_events
        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        $license->refresh();
        $extendedOnce = $license->expires_at->copy();

        $this->assertSame(1, ProcessedStripeEvent::where('event_id', $event['id'])->count());

        // Second delivery (same event.id): must short-circuit on the fast-path
        // ProcessedStripeEvent lookup and return idempotent:true
        $this->signedPost($event)
            ->assertOk()
            ->assertJson(['received' => true, 'idempotent' => true]);

        $license->refresh();
        $this->assertTrue(
            $license->expires_at->diffInSeconds($extendedOnce, true) < 2,
            'replaying invoice.paid must not double-extend the license'
        );

        // Still exactly one row in the dedupe ledger
        $this->assertSame(1, ProcessedStripeEvent::where('event_id', $event['id'])->count());
    }

    // =====================================================================
    // Unknown subscription: acknowledge-and-move-on
    // =====================================================================

    public function test_unknown_subscription_on_invoice_paid_is_acknowledged(): void
    {
        $event = [
            'id' => 'evt_ghost_'.uniqid(),
            'type' => 'invoice.paid',
            'data' => [
                'object' => [
                    'id' => 'in_ghost',
                    'object' => 'invoice',
                    'billing_reason' => 'subscription_cycle',
                    'subscription' => 'sub_that_does_not_exist',
                ],
            ],
        ];

        // ModelNotFoundException inside the handler is caught and rewritten
        // to a 200 ACK so Stripe stops retrying a doomed event.
        $this->signedPost($event)
            ->assertOk()
            ->assertJson(['error' => 'resource not found', 'acknowledged' => true]);
    }

    // =====================================================================
    // Unhandled event types are silently OK
    // =====================================================================

    public function test_unhandled_event_type_returns_200_without_side_effects(): void
    {
        $event = [
            'id' => 'evt_other_'.uniqid(),
            'type' => 'customer.updated',
            'data' => ['object' => ['id' => 'cus_other']],
        ];

        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        // Event ID still recorded so retries don't re-invoke the (empty) match arm
        $this->assertSame(1, ProcessedStripeEvent::where('event_id', $event['id'])->count());
    }

    public function test_subscription_updated_irrelevant_status_is_silently_acknowledged(): void
    {
        // Statuses other than past_due and active (e.g. trialing, incomplete)
        // are silently acked without any database side effects.
        $event = [
            'id' => 'evt_subupdate_'.uniqid(),
            'type' => 'customer.subscription.updated',
            'data' => [
                'object' => [
                    'id' => 'sub_test_update',
                    'object' => 'subscription',
                    'status' => 'trialing',
                ],
            ],
        ];

        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        $this->assertSame(1, ProcessedStripeEvent::where('event_id', $event['id'])->count());
    }

    // =====================================================================
    // customer.subscription.updated: past_due grace window tracking
    // =====================================================================

    public function test_subscription_updated_past_due_sets_past_due_since(): void
    {
        $user = $this->makeUser('pastdue@example.com');
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_pastdue',
            'stripe_subscription_id' => 'sub_pastdue',
            'expires_at' => now()->addYear(),
        ]);

        $this->assertNull($license->past_due_since);

        $event = [
            'id' => 'evt_pastdue_'.uniqid(),
            'type' => 'customer.subscription.updated',
            'data' => [
                'object' => [
                    'id' => 'sub_pastdue',
                    'object' => 'subscription',
                    'status' => 'past_due',
                ],
            ],
        ];

        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        $license->refresh();
        $this->assertNotNull($license->past_due_since, 'past_due_since should be set when Stripe reports past_due');
        $this->assertTrue(
            $license->past_due_since->diffInSeconds(now(), true) < 5,
            'past_due_since should be approximately now()'
        );
    }

    public function test_subscription_updated_past_due_is_idempotent_and_does_not_overwrite_timestamp(): void
    {
        $user = $this->makeUser('pastdue-idem@example.com');
        $originalPastDue = now()->subHours(10);
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_pastdue_idem',
            'stripe_subscription_id' => 'sub_pastdue_idem',
            'expires_at' => now()->addYear(),
            'past_due_since' => $originalPastDue,
        ]);

        $event = [
            'id' => 'evt_pastdue_idem_'.uniqid(),
            'type' => 'customer.subscription.updated',
            'data' => [
                'object' => [
                    'id' => 'sub_pastdue_idem',
                    'object' => 'subscription',
                    'status' => 'past_due',
                ],
            ],
        ];

        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        $license->refresh();
        // The original timestamp must NOT be overwritten — grace window is
        // anchored to the first past_due event, not the most recent retry.
        $this->assertTrue(
            $license->past_due_since->diffInSeconds($originalPastDue, true) < 2,
            'past_due_since must not be overwritten on a repeat past_due event'
        );
    }

    public function test_subscription_updated_active_recovery_clears_past_due_since(): void
    {
        $user = $this->makeUser('recovery@example.com');
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_recovery',
            'stripe_subscription_id' => 'sub_recovery',
            'expires_at' => now()->addYear(),
            'past_due_since' => now()->subHours(48),
        ]);

        $this->assertNotNull($license->past_due_since);

        $event = [
            'id' => 'evt_recovery_'.uniqid(),
            'type' => 'customer.subscription.updated',
            'data' => [
                'object' => [
                    'id' => 'sub_recovery',
                    'object' => 'subscription',
                    'status' => 'active',
                ],
            ],
        ];

        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        $license->refresh();
        $this->assertNull($license->past_due_since, 'payment recovery must clear past_due_since');
    }

    public function test_subscription_updated_active_with_no_past_due_is_a_noop(): void
    {
        // active status on a license that was never past_due should not error
        $user = $this->makeUser('clean-renewal@example.com');
        $license = License::create([
            'id' => app(LicenseService::class)->generateKey(),
            'user_id' => $user->id,
            'email' => $user->email,
            'stripe_customer_id' => 'cus_clean',
            'stripe_subscription_id' => 'sub_clean',
            'expires_at' => now()->addYear(),
            'past_due_since' => null,
        ]);

        $event = [
            'id' => 'evt_clean_'.uniqid(),
            'type' => 'customer.subscription.updated',
            'data' => [
                'object' => [
                    'id' => 'sub_clean',
                    'object' => 'subscription',
                    'status' => 'active',
                ],
            ],
        ];

        $this->signedPost($event)->assertOk()->assertJson(['received' => true]);

        $license->refresh();
        // Still null — no error, no spurious side effects
        $this->assertNull($license->past_due_since);
    }
}
