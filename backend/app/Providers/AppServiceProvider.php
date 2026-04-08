<?php

namespace App\Providers;

use App\Models\User;
use App\Observers\UserObserver;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void
    {
        User::observe(UserObserver::class);

        // Layered rate limit on /api/validate: per-IP 60/min (broad cap)
        // AND per-key 6/hr (caps damage from a single compromised key
        // regardless of attacker IP rotation).
        RateLimiter::for('daemon-validate', function (Request $request) {
            $key = $request->input('key');
            $limits = [
                Limit::perMinute(60)->by('validate-ip:'.$request->ip()),
            ];

            if (is_string($key) && $key !== '') {
                $limits[] = Limit::perHour(6)->by('validate-key:'.$key);
            }

            return $limits;
        });

        VerifyEmail::createUrlUsing(function (object $notifiable) {
            $siteUrl = config('daemon8.site_url');

            // SSRF defense: pass only the path+query to the frontend so a
            // crafted verify_path param can't redirect the SSR fetch to an
            // arbitrary host.
            $signedApiUrl = URL::temporarySignedRoute(
                'verification.verify',
                now()->addMinutes(60),
                [
                    'id' => $notifiable->getKey(),
                    'hash' => sha1($notifiable->getEmailForVerification()),
                ],
            );

            $parts = parse_url($signedApiUrl);
            $pathAndQuery = ($parts['path'] ?? '').(isset($parts['query']) ? '?'.$parts['query'] : '');

            return "{$siteUrl}/verify-email?".http_build_query([
                'verify_path' => $pathAndQuery,
            ]);
        });

        VerifyEmail::toMailUsing(function (object $notifiable, string $url) {
            return (new MailMessage)
                ->subject('Verify your Daemon8 email')
                ->view('emails.verify-email', [
                    'url' => $url,
                    'name' => $notifiable->name ?? null,
                ]);
        });
    }
}
