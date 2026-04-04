<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Resend\Client;

class EmailService
{
    private Client $resend;

    public function __construct()
    {
        $this->resend = \Resend::client(config('services.resend.api_key'));
    }

    public function sendPurchaseConfirmation(string $email): void
    {
        $this->send([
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

    public function sendCancellationNotice(string $email, string $expiresAt): void
    {
        $this->send([
            'from' => 'Daemon8 <hello@daemon8.ai>',
            'to' => [$email],
            'subject' => 'Daemon8 subscription cancelled',
            'text' => "Your Daemon8 license will remain active until {$expiresAt}. After that date, the daemon will stop running.",
        ]);
    }

    public function sendWaitlistConfirmation(string $email, string $confirmUrl): void
    {
        $this->send([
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

    private function send(array $params): void
    {
        try {
            $this->resend->emails->send($params);
        } catch (\Throwable $e) {
            Log::warning('Email send failed: ' . $e->getMessage(), [
                'to' => $params['to'] ?? [],
                'subject' => $params['subject'] ?? '',
            ]);
        }
    }
}
