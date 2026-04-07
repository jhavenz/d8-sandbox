<?php

namespace App\Services;

use App\Jobs\SendCancellationNoticeEmail;
use App\Jobs\SendPurchaseConfirmationEmail;
use App\Jobs\SendWaitlistConfirmationEmail;
use Resend\Client;

/**
 * Facade for the three transactional emails sent by the backend.
 *
 * The public `sendX()` methods dispatch queued jobs so callers never
 * block on Resend's HTTP latency. The `doSendX()` methods are called by
 * the job workers and perform the actual Resend API calls. doSend
 * methods intentionally re-raise exceptions so Laravel's retry
 * machinery ($tries + $backoff on each Job class) engages on transient
 * failures. Silently catching here would make retries meaningless.
 */
class EmailService
{
    private Client $resend;

    public function __construct()
    {
        $this->resend = \Resend::client(config('services.resend.api_key'));
    }

    // ---- Public dispatch surface (used by controllers + webhook handlers)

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

    // ---- Worker-side methods (called from job handlers). Exceptions
    //      propagate so that retry backoff applies on transient failures.

    public function doSendPurchaseConfirmation(string $email): void
    {
        $this->resend->emails->send([
            'from' => 'Daemon8 <hello@daemon8.ai>',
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
            'from' => 'Daemon8 <hello@daemon8.ai>',
            'to' => [$email],
            'subject' => 'Daemon8 subscription cancelled',
            'text' => "Your Daemon8 license will remain active until {$expiresAt}. After that date, the daemon will stop running.",
        ]);
    }

    public function doSendWaitlistConfirmation(string $email, string $confirmUrl): void
    {
        $this->resend->emails->send([
            'from' => 'Daemon8 <hello@daemon8.ai>',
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
