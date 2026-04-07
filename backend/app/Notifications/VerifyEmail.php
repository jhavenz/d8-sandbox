<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail as FrameworkVerifyEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Queued version of Laravel's built-in VerifyEmail notification.
 *
 * The `createUrlUsing` and `toMailUsing` static callbacks registered in
 * AppServiceProvider::boot() still fire for this subclass via late
 * static binding, so the SSRF-safe verify_path link format and the
 * branded blade template both work unchanged.
 */
class VerifyEmail extends FrameworkVerifyEmail implements ShouldQueue
{
    use Queueable;
}
