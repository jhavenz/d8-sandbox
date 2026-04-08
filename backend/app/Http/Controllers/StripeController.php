<?php

namespace App\Http\Controllers;

use App\Models\License;
use App\Models\ProcessedStripeEvent;
use App\Models\User;
use App\Services\EmailService;
use App\Services\LicenseService;
use App\Services\ReferralService;
use App\Services\StripeService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Stripe\Checkout\Session;
use Stripe\Event;
use Stripe\Exception\InvalidRequestException;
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

        $discounts = [];
        $extraMetadata = [];

        $referralCode = strtoupper((string) $request->input('referral_code', ''));
        if ($referralCode) {
            $referrer = User::where('referral_code', $referralCode)->first();

            $eligibleForDiscount = $referrer
                && $referrer->id !== $user->id
                && ! $user->referral_discount_used_at;

            if ($eligibleForDiscount) {
                $discounts[] = ['coupon' => config('services.stripe.referral_coupon')];
                $extraMetadata['referrer_user_id'] = $referrer->id;
                $extraMetadata['referral_coupon_id'] = config('services.stripe.referral_coupon');
            }
        }

        try {
            $session = $stripe->createCheckoutSession(
                $user->email,
                $trialLicense?->id,
                $discounts,
                $extraMetadata,
            );
        } catch (InvalidRequestException $e) {
            // Stripe rejected the session due to a discount conflict (e.g. customer
            // already has a coupon). Retry without the referral discount so the
            // purchase is never blocked by a referral code.
            if (! empty($discounts) && (str_contains($e->getMessage(), 'discount') || str_contains($e->getMessage(), 'coupon'))) {
                Log::warning('referral_coupon_rejected_by_stripe', [
                    'user_id' => $user->id,
                    'coupon' => config('services.stripe.referral_coupon'),
                    'error' => $e->getMessage(),
                ]);
                $session = $stripe->createCheckoutSession($user->email, $trialLicense?->id);
            } else {
                throw $e;
            }
        }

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
        ReferralService $referralService,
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
                        $referralService,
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
                    'customer.subscription.updated' => null, // silent ack; cancelled_at is set at request time, renewal stacking handles quantity changes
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
        ReferralService $referralService,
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

        // Every license on this subscription shares the same
        // stripe_subscription_id; that's how extend()/nullifySubscription() find them.
        $user = User::where('email', $email)->first();
        if ($user && $quantity > 1) {
            for ($i = 1; $i < $quantity; $i++) {
                $licenseService->createPaidLicense($user, $customerId, $subscriptionId);
            }
        }

        // Sync user-level stripe_customer_id so the rewards job can post balance credits.
        if ($user && ! $user->stripe_customer_id) {
            $user->update(['stripe_customer_id' => $customerId]);
        }

        // Attribute referral if a coupon was applied via a referral code.
        $referrerUserId = $session->metadata['referrer_user_id'] ?? null;
        $couponApplied = isset($session->metadata['referral_coupon_id']);

        if ($user && $referrerUserId && $couponApplied) {
            $referrer = User::find($referrerUserId);

            if ($referrer && $referrer->id !== $user->id) {
                $user->update(['referral_discount_used_at' => now()]);

                // UNIQUE on stripe_event_key prevents double-creation on
                // duplicate webhook deliveries.
                $referralService->createHoldRecord($referrer, $user, $session->id);

                if (! $user->referred_by_user_id) {
                    $user->update(['referred_by_user_id' => $referrer->id]);
                }
            }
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
