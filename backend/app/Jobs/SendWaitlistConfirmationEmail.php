<?php

namespace App\Jobs;

use App\Services\EmailService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Throwable;

class SendWaitlistConfirmationEmail implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [30, 120, 300];

    public function __construct(
        public readonly string $email,
        public readonly string $confirmUrl,
    ) {}

    public function handle(EmailService $emailService): void
    {
        $emailService->doSendWaitlistConfirmation($this->email, $this->confirmUrl);
    }

    public function failed(Throwable $e): void
    {
        Log::warning('waitlist confirmation email failed after retries', [
            'to' => $this->email,
            'error' => $e->getMessage(),
        ]);
    }
}
