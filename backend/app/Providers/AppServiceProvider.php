<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\RateLimiter;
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
        // Rate limiter for /api/validate, the daemon-facing license refresh.
        // Legitimate daemons call this ~3x/day. Two layered limits:
        //   - per-IP: 60/minute (broad abuse cap)
        //   - per-key: 6/hour (primary defense -- caps damage from a single
        //     compromised key regardless of attacker IP rotation)
        // A request must pass BOTH limits; either tripping returns 429.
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

            // Generate a full signed Laravel API URL, then extract ONLY the
            // path + query to send to the frontend. The frontend prepends its
            // own LARAVEL_API_URL config before fetching, so the user-facing
            // query param cannot be used to redirect the SSR fetch to an
            // arbitrary host (SSRF defense).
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
