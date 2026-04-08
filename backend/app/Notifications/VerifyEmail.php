<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail as FrameworkVerifyEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;

// Queued subclass; the createUrlUsing/toMailUsing callbacks in
// AppServiceProvider still fire via late static binding.
class VerifyEmail extends FrameworkVerifyEmail implements ShouldQueue
{
    use Queueable;
}
