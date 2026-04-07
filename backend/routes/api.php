<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\LicenseController;
use App\Http\Controllers\StripeController;
use App\Http\Controllers\ValidateController;
use App\Http\Controllers\WaitlistController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Auth -- OAuth flow (browser-facing redirects, no Origin check -- the
// browser navigates top-level through the OAuth provider round-trip)
Route::get('/auth/{provider}', [AuthController::class, 'redirect'])
    ->where('provider', 'google|github');
Route::get('/auth/callback/{provider}', [AuthController::class, 'callback'])
    ->where('provider', 'google|github');

// Auth -- email/password login (throttled + origin-checked to prevent
// login CSRF from a malicious page)
Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware(['throttle:5,1', 'origin']);

// Auth -- session (all mutating endpoints gated by origin check)
Route::middleware(['auth', 'origin'])->group(function () {
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/password', [AuthController::class, 'setPassword']);
    Route::get('/user/providers', [AuthController::class, 'providers']);

    Route::post('/auth/verify-email/resend', [AuthController::class, 'resendVerification'])
        ->middleware('throttle:6,1');
});

// Email verification -- no auth required so users can click email links
// even if not logged in. Signed middleware validates Laravel's URL signature + expiry.
Route::get('/auth/verify-email/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware('signed')
    ->name('verification.verify');

// Licenses -- authenticated + origin-checked
Route::middleware(['auth', 'origin'])->group(function () {
    Route::get('/licenses', [LicenseController::class, 'index']);
    Route::post('/licenses/{license}/deactivate', [LicenseController::class, 'deactivate']);
    Route::get('/licenses/{license}/stripe-customer', [LicenseController::class, 'stripeCustomer']);
});

// Validate -- daemon binary (wide CORS + layered rate limits)
// Layered throttle via the 'daemon-validate' named limiter:
//   - 60/minute per IP (broad abuse cap)
//   - 6/hour per license key (caps damage from a compromised key)
// Deliberately NOT origin-checked: the daemon is not a browser, and
// license-key knowledge + machine binding is its auth.
Route::post('/validate', [ValidateController::class, 'validate'])
    ->middleware(['validate.cors', 'throttle:daemon-validate']);
Route::options('/validate', fn () => response('', 204))
    ->middleware('validate.cors');

// Stripe (requires verified email + origin check)
Route::middleware(['auth', 'verified', 'origin'])->group(function () {
    Route::post('/stripe/checkout', [StripeController::class, 'checkout']);
    Route::post('/stripe/portal', [StripeController::class, 'portal']);
});
// Stripe webhook -- authenticated by Stripe signature, NOT origin-checked
// (Stripe calls us from its own infrastructure with no browser Origin).
Route::post('/stripe/webhook', [StripeController::class, 'webhook']);

// Waitlist -- public, but POSTs are origin-checked to prevent forced
// cross-site signup / confirmation.
Route::get('/waitlist/{email}', [WaitlistController::class, 'check']);
Route::post('/waitlist', [WaitlistController::class, 'subscribe'])
    ->middleware('origin');
Route::post('/waitlist/confirm', [WaitlistController::class, 'confirm'])
    ->middleware('origin');

if (app()->environment('testing')) {
    Route::get('/_debug/ip', fn (Request $r) => response()->json(['ip' => $r->ip()]));
}
