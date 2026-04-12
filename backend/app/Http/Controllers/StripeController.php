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

        // v2: Free users have no license record; pass null so the webhook
        // creates a new paid license via createPaidLicense() on completion.
        $session = $stripe->createCheckoutSession($user->email, null);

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

        // Fast-path idempotency. The authoritative guard is the PK insert below.
        if (ProcessedStripeEvent::whereKey($event->id)->exists()) {
            return response()->json(['received' => true, 'idempotent' => true]);
        }

        // Pre-fetch anything requiring network I/O before opening the transaction
        // so we don't hold row locks across a Stripe round-trip.
        $checkoutQuantity = 1;
        if ($event->type === 'checkout.session.completed') {
            $checkoutQuantity = $stripe->retrieveCheckoutQuantity($event->data->object->id);
        }

        try {
            DB::transaction(function () use ($event, $licenseService, $emailService, $checkoutQuantity) {
                // Claim the event ID first; a racing retry hits the PK constraint
                // and the whole transaction rolls back cleanly.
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
                    'customer.subscription.updated' => $this->handleSubscriptionUpdated(
                        $event->data->object,
                    ),
                    default => null,
                };
            });
        } catch (UniqueConstraintViolationException) {
            return response()->json(['received' => true, 'idempotent' => true]);
        } catch (ModelNotFoundException $e) {
            // Ack a doomed event (e.g. subscription with no matching licenses)
            // so Stripe stops retrying.
            report($e);

            return response()->json(['error' => 'resource not found', 'acknowledged' => true], 200);
        } catch (\Throwable $e) {
            // 500 → Stripe retries. Transaction rolled back, event_id not claimed.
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

        $licenseId = $session->metadata['license_id'] ?? null;

        $license = $licenseId
            ? License::where('id', $licenseId)->lockForUpdate()->first()
            : null;

        if ($license) {
            // Direct metadata-bound path: existing license ID was in checkout metadata.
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

            // Try the email-based upgrade path first. Under v2 this will throw
            // ModelNotFoundException for any user who has no existing license record
            // (i.e. all Free users). The catch below handles that as the normal path.
            // Log the branch so we can measure how often v1-style records are still
            // being hit in production; when the count reaches zero we can delete upgrade().
            try {
                Log::info('stripe.checkout_upgrade_v1_path', [
                    'session_id' => $session->id,
                    'email' => $email,
                ]);
                $licenseService->upgrade($email, $customerId, $subscriptionId);
            } catch (ModelNotFoundException) {
                // v2 normal case: Free user has no existing license record.
                // Lookup the user by email and create the first paid license.
                $user = User::where('email', $email)->firstOrFail();
                $licenseService->createPaidLicense($user, $customerId, $subscriptionId);
            }
        }

        // Every license on this subscription shares the same
        // stripe_subscription_id; that's how extend()/nullifySubscription() find them.
        $user = User::where('email', $email)->first();
        if ($user && $quantity > 1) {
            for ($i = 1; $i < $quantity; $i++) {
                $licenseService->createPaidLicense($user, $customerId, $subscriptionId);
            }
        }

        // Sync user-level stripe_customer_id.
        if ($user && ! $user->stripe_customer_id) {
            $user->update(['stripe_customer_id' => $customerId]);
        }

        $emailService->sendPurchaseConfirmation($email);
    }

    private function handleInvoicePaid(Invoice $invoice, LicenseService $licenseService): void
    {
        // checkout.session.completed already stacked the first year; skip to avoid double-stacking.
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

    /**
     * Track Stripe past_due status changes for the 72-hour grace window.
     *
     * On past_due: record past_due_since if not already set (idempotent — never
     * overwrite the original timestamp so the grace window is anchored correctly).
     *
     * On recovery to active: clear past_due_since so deriveStatus() returns active
     * on the next license verification call.
     *
     * All other subscription statuses (trialing, incomplete, unpaid, etc.) are
     * silently acknowledged — our model does not track them.
     */
    private function handleSubscriptionUpdated(Subscription $subscription): void
    {
        $subscriptionId = $subscription->id;

        if ($subscription->status === 'past_due') {
            License::where('stripe_subscription_id', $subscriptionId)
                ->whereNull('past_due_since')
                ->update(['past_due_since' => now()]);
        } elseif ($subscription->status === 'active') {
            // Payment recovered. Clear the grace timer so the signed token
            // returns status=active on the daemon's next re-verify call.
            License::where('stripe_subscription_id', $subscriptionId)
                ->whereNotNull('past_due_since')
                ->update(['past_due_since' => null]);
        }
    }

    private function handleSubscriptionDeleted(
        Subscription $subscription,
        LicenseService $licenseService,
        EmailService $emailService,
    ): void {
        $licenses = $licenseService->nullifySubscription($subscription->id);

        // All licenses on a subscription share user + expires_at; send one email, not N.
        $first = $licenses->first();
        $user = $first->user;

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
