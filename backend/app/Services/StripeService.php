<?php

namespace App\Services;

use Stripe\Checkout\Session;
use Stripe\BillingPortal\Session as PortalSession;
use Stripe\Event;
use Stripe\Stripe;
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
}
