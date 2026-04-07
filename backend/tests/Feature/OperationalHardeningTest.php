<?php

namespace Tests\Feature;

use App\Jobs\SendCancellationNoticeEmail;
use App\Jobs\SendPurchaseConfirmationEmail;
use App\Jobs\SendWaitlistConfirmationEmail;
use App\Notifications\VerifyEmail;
use App\Services\EmailService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class OperationalHardeningTest extends TestCase
{
    use RefreshDatabase;

    // ---- TrustProxies ----

    // With trust_proxies=* and X-Forwarded-For set, $request->ip() must
    // return the forwarded client IP, not the direct caller. If this
    // regresses, the per-IP throttle on /api/validate silently degrades
    // to "everyone shares one bucket" behind Caddy.
    public function test_request_ip_honors_x_forwarded_for(): void
    {
        $response = $this->withHeaders([
            'X-Forwarded-For' => '203.0.113.45',
        ])->get('/up');

        $response->assertOk();

        // Assert at the framework level: the next request created by the
        // test client with this header will have the forwarded IP.
        $forwarded = request()->ip();
        $this->assertSame('203.0.113.45', $forwarded);
    }

    // ---- EmailService dispatches jobs instead of sending sync ----

    public function test_send_purchase_confirmation_dispatches_job(): void
    {
        Queue::fake();

        app(EmailService::class)->sendPurchaseConfirmation('buyer@example.com');

        Queue::assertPushed(
            SendPurchaseConfirmationEmail::class,
            fn ($job) => $job->email === 'buyer@example.com'
        );
    }

    public function test_send_cancellation_notice_dispatches_job(): void
    {
        Queue::fake();

        app(EmailService::class)->sendCancellationNotice('cx@example.com', '2027-06-01');

        Queue::assertPushed(
            SendCancellationNoticeEmail::class,
            fn ($job) => $job->email === 'cx@example.com'
                && $job->expiresAt === '2027-06-01'
        );
    }

    public function test_send_waitlist_confirmation_dispatches_job(): void
    {
        Queue::fake();

        app(EmailService::class)->sendWaitlistConfirmation(
            'waiting@example.com',
            'https://daemon8.ai/api/waitlist/confirm?token=abc'
        );

        Queue::assertPushed(
            SendWaitlistConfirmationEmail::class,
            fn ($job) => $job->email === 'waiting@example.com'
                && $job->confirmUrl === 'https://daemon8.ai/api/waitlist/confirm?token=abc'
        );
    }

    // ---- Job classes implement ShouldQueue and carry retry config ----

    public function test_email_jobs_implement_should_queue(): void
    {
        $this->assertInstanceOf(
            ShouldQueue::class,
            new SendPurchaseConfirmationEmail('x@example.com')
        );
        $this->assertInstanceOf(
            ShouldQueue::class,
            new SendCancellationNoticeEmail('x@example.com', '2027-01-01')
        );
        $this->assertInstanceOf(
            ShouldQueue::class,
            new SendWaitlistConfirmationEmail('x@example.com', 'https://x')
        );
    }

    public function test_email_jobs_configure_retries_and_backoff(): void
    {
        $job = new SendPurchaseConfirmationEmail('x@example.com');
        $this->assertSame(3, $job->tries);
        $this->assertSame([30, 120, 300], $job->backoff);
    }

    // ---- VerifyEmail notification is queued ----

    public function test_verify_email_notification_implements_should_queue(): void
    {
        $this->assertInstanceOf(ShouldQueue::class, new VerifyEmail);
    }

    // ---- database queue connection has after_commit enabled ----

    public function test_database_queue_uses_after_commit(): void
    {
        $this->assertTrue(
            config('queue.connections.database.after_commit'),
            'after_commit must be true on the database queue so dispatches inside a transaction are held until commit.'
        );
    }
}
