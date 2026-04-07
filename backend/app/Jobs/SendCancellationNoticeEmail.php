<?php

namespace App\Jobs;

use App\Services\EmailService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Throwable;

class SendCancellationNoticeEmail implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int[] */
    public array $backoff = [30, 120, 300];

    public function __construct(
        public readonly string $email,
        public readonly string $expiresAt,
    ) {}

    public function handle(EmailService $emailService): void
    {
        $emailService->doSendCancellationNotice($this->email, $this->expiresAt);
    }

    public function failed(Throwable $e): void
    {
        Log::warning('cancellation notice email failed after retries', [
            'to' => $this->email,
            'error' => $e->getMessage(),
        ]);
    }
}
