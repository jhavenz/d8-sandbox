<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Models\User;
use App\Services\EmailService;
use App\Services\LicenseService;
use App\Services\StripeService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Stripe\Checkout\Session;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Invoice;
use Stripe\Subscription;

class StripeController extends Controller
{
    public function checkout(Request $request, StripeService $stripe): JsonResponse
    {
        $user = $request->user();
        $trialLicense = $user->licenses()
            ->whereNull('stripe_subscription_id')
            ->whereNull('stripe_customer_id')
            ->orderBy('created_at', 'desc')
            ->first();

        $session = $stripe->createCheckoutSession(
            $user->email,
            $trialLicense?->id,
        );

        if (! $session->url) {
            return response()->json(['error' => 'failed to create checkout session'], 500);
        }

        return response()->json(['url' => $session->url]);
    }

    public function portal(Request $request, StripeService $stripe): JsonResponse
    {
        $licenseId = $request->input('licenseId');
        $license = $request->user()->licenses()->findOrFail($licenseId);

        if (! $license->stripe_customer_id) {
            return response()->json(['error' => 'no stripe customer'], 400);
        }

        $session = $stripe->createPortalSession($license->stripe_customer_id);

        return response()->json(['url' => $session->url]);
    }

    public function webhook(
        Request $request,
        StripeService $stripe,
        LicenseService $licenseService,
        EmailService $emailService,
    ): JsonResponse {
        $signature = $request->header('Stripe-Signature');

        if (! $signature) {
            return response()->json(['error' => 'missing signature'], 400);
        }

        try {
            $event = $stripe->constructWebhookEvent(
                $request->getContent(),
                $signature,
            );
        } catch (SignatureVerificationException) {
            return response()->json(['error' => 'invalid signature'], 400);
        }

        try {
            match ($event->type) {
                'checkout.session.completed' => $this->handleCheckoutCompleted(
                    $event->data->object,
                    $licenseService,
                    $emailService,
                ),
                'invoice.paid' => $this->handleInvoicePaid(
                    $event->data->object,
                    $licenseService,
                ),
                'customer.subscription.deleted' => $this->handleSubscriptionDeleted(
                    $event->data->object,
                    $licenseService,
                    $emailService,
                ),
                default => null,
            };
        } catch (ModelNotFoundException $e) {
            // Business logic error -- acknowledge receipt so Stripe stops retrying
            report($e);

            return response()->json(['error' => 'resource not found', 'acknowledged' => true], 200);
        } catch (\Throwable $e) {
            // Transient error -- return 500 so Stripe retries
            report($e);

            return response()->json(['error' => 'handler failed'], 500);
        }

        return response()->json(['received' => true]);
    }

    private function handleCheckoutCompleted(
        Session $session,
        LicenseService $licenseService,
        EmailService $emailService,
    ): void {
        $email = $session->customer_email ?? $session->customer_details?->email;
        if (! $email) {
            throw new \RuntimeException('checkout session missing customer email');
        }

        $customerId = is_string($session->customer) ? $session->customer : $session->customer?->id;
        $subscriptionId = is_string($session->subscription) ? $session->subscription : $session->subscription?->id;

        if (! $customerId || ! $subscriptionId) {
            throw new \RuntimeException('checkout session missing customer or subscription');
        }

        // Retrieve line items to get quantity (not included in webhook by default)
        $quantity = 1;
        try {
            $lineItems = Session::retrieve($session->id, [
                'expand' => ['line_items'],
            ])->line_items;
            if ($lineItems?->data) {
                $quantity = $lineItems->data[0]->quantity ?? 1;
            }
        } catch (\Throwable) {
            // Fall back to 1 if retrieval fails
        }

        // Use metadata.license_id when available (handles multi-license users);
        // fall back to email lookup for sessions without metadata
        $licenseId = $session->metadata['license_id'] ?? null;

        if ($licenseId) {
            $license = License::findOrFail($licenseId);
            $license->update([
                'stripe_customer_id' => $customerId,
                'stripe_subscription_id' => $subscriptionId,
                'expires_at' => now()->addYear(),
            ]);
        } else {
            $licenseService->upgrade($email, $customerId, $subscriptionId);
        }

        // Create additional licenses for quantity > 1
        $user = User::where('email', $email)->first();
        if ($user && $quantity > 1) {
            for ($i = 1; $i < $quantity; $i++) {
                $licenseService->createPaidLicense($user, $customerId, $subscriptionId);
            }
        }

        $emailService->sendPurchaseConfirmation($email);
    }

    private function handleInvoicePaid(Invoice $invoice, LicenseService $licenseService): void
    {
        if ($invoice->billing_reason === 'subscription_create') {
            return;
        }

        $subscriptionId = is_string($invoice->subscription)
            ? $invoice->subscription
            : $invoice->subscription?->id;

        if (! $subscriptionId) {
            return;
        }

        $licenseService->extend($subscriptionId);
    }

    private function handleSubscriptionDeleted(
        Subscription $subscription,
        LicenseService $licenseService,
        EmailService $emailService,
    ): void {
        $license = $licenseService->nullifySubscription($subscription->id);
        $user = $license->user;
        $emailService->sendCancellationNotice(
            $user?->email ?? $license->email,
            $license->expires_at->format('Y-m-d'),
        );
    }
}
