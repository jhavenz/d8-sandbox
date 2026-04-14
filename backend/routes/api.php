<?php

use App\Http\Controllers\AccountSummaryController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\LicenseController;
use App\Http\Controllers\ReferralController;
use App\Http\Controllers\ReVerifyController;
use App\Http\Controllers\StripeController;
use App\Http\Controllers\ValidateController;
use App\Http\Controllers\WaitlistController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// OAuth flow: top-level browser redirects through provider, no Origin check possible.
Route::get('/auth/{provider}', [AuthController::class, 'redirect'])
    ->where('provider', 'google|github');
Route::get('/auth/callback/{provider}', [AuthController::class, 'callback'])
    ->where('provider', 'google|github');

Route::post('/auth/register', [AuthController::class, 'register'])
    ->middleware(['throttle:10,1', 'origin']);

Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware(['throttle:5,1', 'origin']);

Route::middleware(['auth', 'origin'])->group(function () {
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/password', [AuthController::class, 'setPassword']);
    Route::get('/user/providers', [AuthController::class, 'providers']);

    Route::post('/auth/verify-email/resend', [AuthController::class, 'resendVerification'])
        ->middleware('throttle:6,1');
});

// No auth: signed middleware validates Laravel's URL signature + expiry.
Route::get('/auth/verify-email/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware('signed')
    ->name('verification.verify');

Route::middleware(['auth', 'origin'])->group(function () {
    Route::post('/referral/claim', [ReferralController::class, 'claim'])
        ->middleware('throttle:10,1');
    Route::get('/referral', [ReferralController::class, 'stats']);
});

Route::middleware(['auth', 'origin'])->group(function () {
    Route::get('/licenses', [LicenseController::class, 'index']);
    Route::get('/licenses/free', [LicenseController::class, 'free']);
    Route::post('/licenses/{license}/deactivate', [LicenseController::class, 'deactivate']);
    Route::post('/licenses/{license}/remove', [LicenseController::class, 'remove']);
    Route::get('/licenses/{license}/stripe-customer', [LicenseController::class, 'stripeCustomer']);
    Route::get('/licenses/{license}/devices', [LicenseController::class, 'devices']);

    // Re-verify: literal route before wildcard to prevent 're-verify' being
    // treated as a license model ID in the {license} binding below.
    // session_id path: resolves Stripe checkout session → license for the
    // Pro activation banner (webhook may not have fired yet → 404 is safe).
    Route::post('/licenses/re-verify', [ReVerifyController::class, 'bySessionId']);
    Route::post('/licenses/{license}/re-verify', [ReVerifyController::class, 'byLicenseId']);
});

// Daemon-facing: no session auth (license key is its auth). Throttled + no origin check.
Route::get('/account-summary', [AccountSummaryController::class, 'show'])
    ->middleware('throttle:30,1');

// Daemon-facing: not origin-checked (license key + machine binding is its auth).
// Throttle: see 'daemon-validate' limiter in AppServiceProvider.
Route::post('/validate', [ValidateController::class, 'validate'])
    ->middleware(['validate.cors', 'throttle:daemon-validate']);
Route::options('/validate', fn () => response('', 204))
    ->middleware('validate.cors');

Route::middleware(['auth', 'verified', 'origin'])->group(function () {
    Route::post('/stripe/checkout', [StripeController::class, 'checkout']);
    Route::post('/stripe/portal', [StripeController::class, 'portal']);
});
// Stripe webhook is auth'd by signature, not Origin (no browser involved).
Route::post('/stripe/webhook', [StripeController::class, 'webhook']);

Route::get('/waitlist/{email}', [WaitlistController::class, 'check']);
Route::post('/waitlist', [WaitlistController::class, 'subscribe'])
    ->middleware('origin');
Route::post('/waitlist/confirm', [WaitlistController::class, 'confirm'])
    ->middleware('origin');

if (app()->environment('testing')) {
    Route::get('/_debug/ip', fn (Request $r) => response()->json(['ip' => $r->ip()]));
}
