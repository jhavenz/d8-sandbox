<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        VerifyEmail::createUrlUsing(function (object $notifiable) {
            $siteUrl = config('daemon8.site_url');

            // Generate a signed API URL (Laravel validates signature + expiry)
            $signedApiUrl = URL::temporarySignedRoute(
                'verification.verify',
                now()->addMinutes(60),
                [
                    'id' => $notifiable->getKey(),
                    'hash' => sha1($notifiable->getEmailForVerification()),
                ],
            );

            // Point the email link at the frontend, passing the full signed API URL
            return "{$siteUrl}/verify-email?" . http_build_query([
                'verify_url' => $signedApiUrl,
            ]);
        });

        VerifyEmail::toMailUsing(function (object $notifiable, string $url) {
            return (new MailMessage)
                ->subject('Verify your Daemon8 email')
                ->line('Verify your email address to unlock all Daemon8 features.')
                ->action('Verify Email', $url)
                ->line('If you did not create a Daemon8 account, ignore this email.');
        });
    }
}
