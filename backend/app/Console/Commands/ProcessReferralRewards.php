<?php

namespace App\Console\Commands;

use App\Models\Referral;
use App\Services\EmailService;
use App\Services\StripeService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class ProcessReferralRewards extends Command
{
    protected $signature = 'referrals:process-rewards';

    protected $description = 'Credit referrers whose 14-day hold has elapsed, and reverse stale holds past 90 days.';

    public function handle(StripeService $stripe, EmailService $email): int
    {
        $this->processReadyRewards($stripe, $email);
        $this->reverseStaleHolds();

        return Command::SUCCESS;
    }

    private function processReadyRewards(StripeService $stripe, EmailService $email): void
    {
        $pending = Referral::pendingRewards()->with('referrer', 'referee')->get();

        if ($pending->isEmpty()) {
            return;
        }

        // Accumulate credits per referrer so we send one batched email per person.
        /** @var array<string, int> $creditsByReferrer  user_id => cents */
        $creditsByReferrer = [];

        foreach ($pending as $referral) {
            $referrer = $referral->referrer;

            if (! $referrer?->stripe_customer_id) {
                // Referrer hasn't upgraded yet. The job will pick this up again
                // once their stripe_customer_id is populated (on their next checkout).
                continue;
            }

            try {
                $stripe->postCustomerBalanceCredit(
                    $referrer->stripe_customer_id,
                    -1000,
                    [
                        'referral_id' => $referral->id,
                        'referee_email' => $referral->referee?->email ?? '',
                    ],
                );

                $referral->update([
                    'status' => 'completed',
                    'referrer_credited_at' => now(),
                ]);

                $creditsByReferrer[$referrer->id] = ($creditsByReferrer[$referrer->id] ?? 0) + 1000;
            } catch (\Throwable $e) {
                Log::error('referral_reward_failed', [
                    'referral_id' => $referral->id,
                    'referrer_id' => $referrer->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        // Send one email per referrer for all credits applied in this run.
        foreach ($creditsByReferrer as $userId => $totalCents) {
            $referrer = $pending
                ->first(fn ($r) => $r->referrer_user_id === $userId)
                ?->referrer;

            if ($referrer) {
                $email->sendReferralCreditNotification($referrer->email, $referrer->name ?? '', $totalCents);
            }
        }
    }

    private function reverseStaleHolds(): void
    {
        $stale = Referral::staleHolds()->get();

        foreach ($stale as $referral) {
            $referral->update(['status' => 'reversed']);

            Log::info('referral_hold_expired', [
                'referral_id' => $referral->id,
                'referrer_id' => $referral->referrer_user_id,
                'created_at' => $referral->created_at,
            ]);
        }
    }
}
