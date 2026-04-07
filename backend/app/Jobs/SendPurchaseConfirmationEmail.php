<?php

namespace App\Jobs;

use App\Services\EmailService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Throwable;

class SendPurchaseConfirmationEmail implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int[] Exponential backoff between retries, seconds. */
    public array $backoff = [30, 120, 300];

    public function __construct(public readonly string $email) {}

    public function handle(EmailService $emailService): void
    {
        $emailService->doSendPurchaseConfirmation($this->email);
    }

    public function failed(Throwable $e): void
    {
        Log::warning('purchase confirmation email failed after retries', [
            'to' => $this->email,
            'error' => $e->getMessage(),
        ]);
    }
}
