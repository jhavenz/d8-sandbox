<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Stripe\BillingPortal\Session as PortalSession;
use Stripe\Checkout\Session;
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

    public function createCheckoutSession(string $email, ?string $licenseId): Session
    {
        $siteUrl = config('daemon8.site_url');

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
            'metadata' => $licenseId ? ['license_id' => $licenseId] : [],
            'success_url' => "{$siteUrl}/dashboard?upgrade=success",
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
