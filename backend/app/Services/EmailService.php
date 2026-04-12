<?php

namespace App\Services;

use App\Jobs\SendCancellationNoticeEmail;
use App\Jobs\SendPurchaseConfirmationEmail;
use App\Jobs\SendReferralCreditEmail;
use App\Jobs\SendWaitlistConfirmationEmail;
use Resend\Client;

// sendX() dispatches a queued job; doSendX() runs in the worker and re-raises
// on failure so Laravel's retry machinery (tries + backoff on the Job class) engages.
class EmailService
{
    private Client $resend;

    public function __construct()
    {
        $this->resend = \Resend::client(config('services.resend.api_key'));
    }

    public function sendPurchaseConfirmation(string $email): void
    {
        SendPurchaseConfirmationEmail::dispatch($email);
    }

    public function sendCancellationNotice(string $email, string $expiresAt): void
    {
        SendCancellationNoticeEmail::dispatch($email, $expiresAt);
    }

    public function sendWaitlistConfirmation(string $email, string $confirmUrl): void
    {
        SendWaitlistConfirmationEmail::dispatch($email, $confirmUrl);
    }

    public function sendReferralCreditNotification(string $email, string $name, int $totalCreditCents): void
    {
        SendReferralCreditEmail::dispatch($email, $name, $totalCreditCents);
    }

    /**
     * Send the 48-hour expiry warning directly (not queued).
     *
     * Inline delivery is intentional: if Resend fails, the caller logs and
     * continues. The expiry_warning_sent_at flag on the license ensures this
     * email fires exactly once per lapse cycle regardless of retry behavior.
     */
    public function sendExpiryWarning(string $email): void
    {
        $siteUrl = config('daemon8.site_url');

        $this->resend->emails->send([
            'from' => 'Daemon8 <mail@havy.tech>',
            'to' => [$email],
            'subject' => 'Your Daemon8 Pro subscription expires in 48 hours',
            'text' => implode("\n", [
                'Your Daemon8 Pro subscription is ending. Browser and device',
                'observation will stop working when it expires.',
                '',
                'Renew now to keep Pro features active:',
                "  {$siteUrl}/dashboard",
                '',
                "You're receiving this because you have an active Daemon8 Pro",
                'subscription at daemon8.ai.',
            ]),
        ]);
    }

    public function doSendPurchaseConfirmation(string $email): void
    {
        $this->resend->emails->send([
            'from' => 'Daemon8 <mail@havy.tech>',
            'to' => [$email],
            'subject' => 'Your Daemon8 License',
            'text' => implode("\n", [
                'Your Daemon8 license is now active. Thank you for your purchase.',
                '',
                'Manage your subscription from the dashboard:',
                '  https://daemon8.ai/dashboard',
                '',
                '-- The Daemon8 Team',
            ]),
        ]);
    }

    public function doSendCancellationNotice(string $email, string $expiresAt): void
    {
        $this->resend->emails->send([
            'from' => 'Daemon8 <mail@havy.tech>',
            'to' => [$email],
            'subject' => 'Daemon8 subscription cancelled',
            'text' => "Your Daemon8 license will remain active until {$expiresAt}. After that date, the daemon will stop running.",
        ]);
    }

    public function doSendReferralCreditNotification(string $email, string $name, int $totalCreditCents): void
    {
        $dollars = number_format($totalCreditCents / 100, 0);
        $greeting = $name ? "Hi {$name}," : 'Hi,';

        $this->resend->emails->send([
            'from' => 'Daemon8 <mail@havy.tech>',
            'to' => [$email],
            'subject' => "You've earned \${$dollars} in referral credits",
            'text' => implode("\n", [
                $greeting,
                '',
                "You've earned \${$dollars} in referral credits on Daemon8. The credit has been",
                'applied to your account and will automatically reduce your next invoice.',
                '',
                'Sign in to your dashboard to see your referral stats:',
                '  https://daemon8.ai/dashboard',
                '',
                '-- The Daemon8 Team',
            ]),
        ]);
    }

    public function doSendWaitlistConfirmation(string $email, string $confirmUrl): void
    {
        $this->resend->emails->send([
            'from' => 'Daemon8 <mail@havy.tech>',
            'to' => [$email],
            'subject' => 'Confirm your spot on the Daemon8 waitlist',
            'text' => implode("\n", [
                'Confirm your email to join the Daemon8 waitlist:',
                '',
                $confirmUrl,
                '',
                "If you didn't request this, you can ignore this email.",
            ]),
        ]);
    }
}
