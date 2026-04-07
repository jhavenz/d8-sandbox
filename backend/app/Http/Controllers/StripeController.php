<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Models\ProcessedStripeEvent;
use App\Models\User;
use App\Services\EmailService;
use App\Services\LicenseService;
use App\Services\StripeService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Stripe\Checkout\Session;
use Stripe\Event;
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

        // Fast-path idempotency check: if we've already processed this event,
        // ack immediately. The authoritative guard is the PK insert below
        // inside the transaction -- this check just avoids the work.
        if (ProcessedStripeEvent::whereKey($event->id)->exists()) {
            return response()->json(['received' => true, 'idempotent' => true]);
        }

        // Pre-fetch anything that requires network I/O BEFORE opening a
        // transaction. Holding row locks across a Stripe round-trip is a
        // lock-duration disaster waiting for a Stripe incident.
        $checkoutQuantity = 1;
        if ($event->type === 'checkout.session.completed') {
            $checkoutQuantity = $stripe->retrieveCheckoutQuantity($event->data->object->id);
        }

        try {
            DB::transaction(function () use ($event, $licenseService, $emailService, $checkoutQuantity) {
                // Claim the event ID first inside the transaction. A concurrent
                // retry that slips past the fast-path check will hit the PK
                // constraint here and the whole transaction rolls back; the
                // outer catch returns 200 so Stripe stops retrying.
                ProcessedStripeEvent::create([
                    'event_id' => $event->id,
                    'type' => $event->type,
                    'processed_at' => now(),
                ]);

                match ($event->type) {
                    'checkout.session.completed' => $this->handleCheckoutCompleted(
                        $event->data->object,
                        $licenseService,
                        $emailService,
                        $checkoutQuantity,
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
            });
        } catch (UniqueConstraintViolationException) {
            // Racing duplicate delivery -- another worker already processed
            // this event. Ack so Stripe stops retrying.
            return response()->json(['received' => true, 'idempotent' => true]);
        } catch (ModelNotFoundException $e) {
            // Business logic error (e.g. subscription with no matching licenses).
            // Acknowledge receipt so Stripe stops retrying a doomed event.
            report($e);

            return response()->json(['error' => 'resource not found', 'acknowledged' => true], 200);
        } catch (\Throwable $e) {
            // Transient error -- return 500 so Stripe retries. The transaction
            // rolled back, so the event_id is NOT claimed and the retry will
            // re-run cleanly.
            report($e);

            return response()->json(['error' => 'handler failed'], 500);
        }

        return response()->json(['received' => true]);
    }

    private function handleCheckoutCompleted(
        Session $session,
        LicenseService $licenseService,
        EmailService $emailService,
        int $quantity,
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

        // Upgrade the trial license (or the one pinned in metadata) first.
        // Stacking math preserves any unused trial days.
        $licenseId = $session->metadata['license_id'] ?? null;

        $license = $licenseId
            ? License::where('id', $licenseId)->lockForUpdate()->first()
            : null;

        if ($license) {
            $license->update([
                'stripe_customer_id' => $customerId,
                'stripe_subscription_id' => $subscriptionId,
                'expires_at' => ($license->expires_at && $license->expires_at->isFuture()
                    ? $license->expires_at
                    : now())->copy()->addYear(),
            ]);
        } else {
            if ($licenseId) {
                Log::error('stripe.metadata_license_id_missing', [
                    'session_id' => $session->id,
                    'metadata_license_id' => $licenseId,
                    'email' => $email,
                ]);
            }
            $licenseService->upgrade($email, $customerId, $subscriptionId);
        }

        // Create the remaining paid licenses for quantity > 1. Every license
        // on this subscription shares the same stripe_subscription_id, which
        // is how extend() and nullifySubscription() find them later.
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
        // subscription_create is the first invoice -- checkout.session.completed
        // already set expires_at for it. Skip to avoid double-stacking.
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
        $licenses = $licenseService->nullifySubscription($subscription->id);

        // All licenses on a subscription share the same expires_at and the
        // same user. Send one cancellation email, not N.
        $first = $licenses->first();
        $user = $first->user;

        // Defense in depth; expires_at is currently NOT NULL at DB level, but
        // if a future migration ever relaxes that we must not crash the
        // webhook handler trying to format null as a date.
        if ($first->expires_at === null) {
            Log::warning('skipping cancellation email: license has null expires_at', [
                'license_id' => $first->id,
                'subscription_id' => $subscription->id,
            ]);

            return;
        }

        $emailService->sendCancellationNotice(
            $user?->email ?? $first->email,
            $first->expires_at->format('Y-m-d'),
        );
    }
}
