<?php

namespace App\Services;

use App\Jobs\SendCancellationNoticeEmail;
use App\Jobs\SendPurchaseConfirmationEmail;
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
