<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\LicenseController;
use App\Http\Controllers\StripeController;
use App\Http\Controllers\ValidateController;
use App\Http\Controllers\WaitlistController;
use Illuminate\Support\Facades\Route;

// Auth -- OAuth flow (browser-facing)
Route::get('/auth/{provider}', [AuthController::class, 'redirect'])
    ->where('provider', 'google|github');
Route::get('/auth/callback/{provider}', [AuthController::class, 'callback'])
    ->where('provider', 'google|github');

// Auth -- email/password login
Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');

// Auth -- session
Route::middleware('auth')->group(function () {
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/password', [AuthController::class, 'setPassword']);
    Route::get('/user/providers', [AuthController::class, 'providers']);

    Route::post('/auth/verify-email/resend', [AuthController::class, 'resendVerification'])
        ->middleware('throttle:6,1');
});

// Email verification -- no auth required so users can click email links
// even if not logged in. Security: user looked up by ID, hash validated
// against sha1(email). Cannot be forged without knowing the user's email.
Route::get('/auth/verify-email/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->name('verification.verify');

// Licenses -- authenticated
Route::middleware('auth')->group(function () {
    Route::get('/licenses', [LicenseController::class, 'index']);
    Route::post('/licenses/{license}/deactivate', [LicenseController::class, 'deactivate']);
    Route::get('/licenses/{license}/stripe-customer', [LicenseController::class, 'stripeCustomer']);
});

// Licenses -- no auth (daemon binary / internal)
Route::get('/licenses/by-key/{key}', [LicenseController::class, 'showByKey']);
Route::post('/licenses/by-key/{key}/activate', [LicenseController::class, 'activate']);
Route::post('/licenses/by-key/{key}/verify', [LicenseController::class, 'verify']);

// Validate -- daemon binary (wide CORS)
Route::post('/validate', [ValidateController::class, 'validate'])
    ->middleware('validate.cors');
Route::options('/validate', fn () => response('', 204))
    ->middleware('validate.cors');

// Stripe (requires verified email)
Route::middleware(['auth', 'verified'])->group(function () {
    Route::post('/stripe/checkout', [StripeController::class, 'checkout']);
    Route::post('/stripe/portal', [StripeController::class, 'portal']);
});
Route::post('/stripe/webhook', [StripeController::class, 'webhook']);

// Waitlist
Route::get('/waitlist/{email}', [WaitlistController::class, 'check']);
Route::post('/waitlist', [WaitlistController::class, 'subscribe']);
Route::post('/waitlist/confirm', [WaitlistController::class, 'confirm']);
