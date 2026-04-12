<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Stripe\BillingPortal\Session as PortalSession;
use Stripe\Checkout\Session;
use Stripe\Customer;
use Stripe\CustomerBalanceTransaction;
use Stripe\Event;
use Stripe\Stripe;
use Stripe\Subscription;
use Stripe\Webhook;

class StripeService
{
    public function __construct()
    {
        Stripe::setApiKey(config('services.stripe.secret'));
    }

    public function createCheckoutSession(
        string $email,
        ?string $licenseId,
    ): Session {
        $siteUrl = config('daemon8.site_url');

        $metadata = [];
        if ($licenseId) {
            $metadata['license_id'] = $licenseId;
        }

        return Session::create([
            'mode' => 'subscription',
            'customer_email' => $email,
            'line_items' => [[
                'price' => config('services.stripe.price_id'),
                'quantity' => 1,
                'adjustable_quantity' => [
                    'enabled' => true,
                    'minimum' => 1,
                    'maximum' => 10,
                ],
            ]],
            'metadata' => $metadata,
            // {CHECKOUT_SESSION_ID} is a Stripe template variable expanded server-side.
            // The dashboard reads session_id from the URL to call the re-verify endpoint
            // and confirm the license is active before prompting a daemon restart.
            'success_url' => "{$siteUrl}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}",
            'cancel_url' => "{$siteUrl}/dashboard",
        ]);
    }

    public function createPortalSession(string $customerId): PortalSession
    {
        $siteUrl = config('daemon8.site_url');

        return PortalSession::create([
            'customer' => $customerId,
            'return_url' => "{$siteUrl}/dashboard",
        ]);
    }

    public function constructWebhookEvent(string $payload, string $signature): Event
    {
        return Webhook::constructEvent(
            $payload,
            $signature,
            config('services.stripe.webhook_secret'),
        );
    }

    // Caller passes the result into the webhook handler so we don't make
    // a Stripe round-trip while holding row locks. Returns an object with at
    // least a ->subscription property (string|StripeObject|null). Typed as
    // object (not Session) so test mocks can return stdClass without a TypeError.
    public function retrieveCheckoutSession(string $sessionId): object
    {
        return Session::retrieve($sessionId);
    }

    public function retrieveCheckoutQuantity(string $sessionId): int
    {
        try {
            $lineItems = Session::retrieve($sessionId, [
                'expand' => ['line_items'],
            ])->line_items;

            if ($lineItems?->data) {
                return (int) ($lineItems->data[0]->quantity ?? 1);
            }
        } catch (\Throwable $e) {
            Log::warning('failed to retrieve checkout line items, defaulting quantity to 1', [
                'session_id' => $sessionId,
                'error' => $e->getMessage(),
            ]);
        }

        return 1;
    }

    /**
     * Post a credit to a customer's Stripe balance. Amount is in cents.
     * IMPORTANT: negative amount = credit (customer owes less).
     *            positive amount = debit (customer owes more).
     *
     * @param  array<string, string>  $metadata
     */
    public function postCustomerBalanceCredit(string $customerId, int $amountCents, array $metadata = []): void
    {
        CustomerBalanceTransaction::create($customerId, [
            'amount' => $amountCents,
            'currency' => 'usd',
            'description' => 'Referral credit',
            'metadata' => $metadata,
        ]);
    }

    public function decrementSubscriptionQuantity(string $subscriptionId, int $newQuantity): void
    {
        $subscription = Subscription::retrieve($subscriptionId);
        $itemId = $subscription->items->data[0]->id;
        Subscription::update($subscriptionId, [
            'items' => [[
                'id' => $itemId,
                'quantity' => $newQuantity,
            ]],
            'proration_behavior' => 'none',
        ]);
    }

    public function scheduleSubscriptionCancelAtPeriodEnd(string $subscriptionId): void
    {
        Subscription::update($subscriptionId, [
            'cancel_at_period_end' => true,
        ]);
    }
}
