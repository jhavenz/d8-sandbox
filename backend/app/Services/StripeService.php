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

    /**
     * @param  array<array{coupon: string}>  $discounts
     * @param  array<string, string>  $extraMetadata
     */
    public function createCheckoutSession(
        string $email,
        ?string $licenseId,
        array $discounts = [],
        array $extraMetadata = [],
    ): Session {
        $siteUrl = config('daemon8.site_url');

        $metadata = $extraMetadata;
        if ($licenseId) {
            $metadata['license_id'] = $licenseId;
        }

        $params = [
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
            'success_url' => "{$siteUrl}/dashboard?upgrade=success",
            'cancel_url' => "{$siteUrl}/dashboard",
        ];

        if (! empty($discounts)) {
            $params['discounts'] = $discounts;
        }

        return Session::create($params);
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
    // a Stripe round-trip while holding row locks. Returns 1 on any failure.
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
