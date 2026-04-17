<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\UserProvider;
use App\Services\LicenseService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Events\Verified;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Socialite\Facades\Socialite;

class AuthController extends Controller
{
    public function user(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'id' => $user->id,
            'email' => $user->email,
            'name' => $user->name,
            'avatar_url' => $user->avatar_url,
            'has_password' => $user->hasPassword(),
            'email_verified' => $user->hasVerifiedEmail(),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        try {
            $request->validate([
                'email' => 'required|email',
                'password' => 'required|string',
            ]);
        } catch (ValidationException $e) {
            $first = collect($e->errors())->flatten()->first();

            return response()->json(['error' => $first ?? 'Invalid input.'], 422);
        }

        $user = User::where('email', $request->email)->first();

        if ($user && ! $user->hasPassword()) {
            return response()->json(['error' => 'No password set. Sign in with Google or GitHub, then set a password from the dashboard.'], 422);
        }

        if (! Auth::attempt($request->only('email', 'password'))) {
            return response()->json(['error' => 'Invalid email or password.'], 401);
        }

        $request->session()->regenerate();
        $user = Auth::user();

        return response()->json([
            'id' => $user->id,
            'email' => $user->email,
            'name' => $user->name,
            'avatar_url' => $user->avatar_url,
            'has_password' => $user->hasPassword(),
            'email_verified' => $user->hasVerifiedEmail(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(null, 204);
    }

    public function redirect(string $provider): RedirectResponse
    {
        return Socialite::driver($provider)->stateless()->redirect();
    }

    public function callback(
        Request $request,
        string $provider,
    ): RedirectResponse {
        $socialUser = Socialite::driver($provider)->stateless()->user();

        if (! $socialUser->getEmail()) {
            return redirect(config('daemon8.site_url').'/login?error=email_required');
        }

        // Post-commit side effects (Registered event, Auth::login) run after the
        // transaction so listener I/O doesn't hold row locks.
        $wasCreated = false;

        $user = DB::transaction(function () use ($provider, $socialUser, &$wasCreated) {
            $existing = UserProvider::where('provider', $provider)
                ->where('provider_id', $socialUser->getId())
                ->lockForUpdate()
                ->first();

            if ($existing) {
                $user = $existing->user;
                $user->update([
                    'name' => $socialUser->getName(),
                    'avatar_url' => $socialUser->getAvatar(),
                ]);

                if (! $user->hasVerifiedEmail()) {
                    $user->markEmailAsVerified();
                    if ($user->licenses()->doesntExist()) {
                        app(LicenseService::class)->createFreeLicense($user);
                    }
                }

                return $user;
            }

            $user = User::where('email', $socialUser->getEmail())
                ->lockForUpdate()
                ->first();

            if ($user) {
                // createOrFirst catches the race on (provider, provider_id).
                UserProvider::createOrFirst(
                    ['provider' => $provider, 'provider_id' => $socialUser->getId()],
                    ['user_id' => $user->id],
                );

                $user->update([
                    'name' => $user->name ?? $socialUser->getName(),
                    'avatar_url' => $user->avatar_url ?? $socialUser->getAvatar(),
                ]);

                if (! $user->hasVerifiedEmail() && $socialUser->getEmail() === $user->email) {
                    $user->markEmailAsVerified();
                    if ($user->licenses()->doesntExist()) {
                        app(LicenseService::class)->createFreeLicense($user);
                    }
                }

                return $user;
            }

            // Inner transaction = SAVEPOINT on Postgres so a unique-email race
            // can be caught without poisoning the outer transaction.
            try {
                $user = DB::transaction(function () use ($socialUser) {
                    return User::create([
                        'email' => $socialUser->getEmail(),
                        'name' => $socialUser->getName(),
                        'avatar_url' => $socialUser->getAvatar(),
                        'password' => Hash::make(Str::random(32)),
                    ]);
                });
                $wasCreated = true;
            } catch (UniqueConstraintViolationException) {
                // Recover onto the winning row under a lock.
                $user = User::where('email', $socialUser->getEmail())
                    ->lockForUpdate()
                    ->firstOrFail();
                $wasCreated = false;
            }

            $user->markEmailAsVerified();

            UserProvider::createOrFirst(
                ['provider' => $provider, 'provider_id' => $socialUser->getId()],
                ['user_id' => $user->id],
            );

            if ($user->licenses()->doesntExist()) {
                app(LicenseService::class)->createFreeLicense($user);
            }

            return $user;
        });

        // Session::regenerate() below is the OAuth session fixation defense.
        if ($wasCreated) {
            event(new Registered($user));
        }

        Auth::login($user);
        $request->session()->regenerate();

        return redirect(config('daemon8.site_url').'/dashboard');
    }

    public function setPassword(Request $request): JsonResponse
    {
        $user = $request->user();

        try {
            if ($user->hasPassword()) {
                $request->validate([
                    'current_password' => 'required|string',
                    'password' => 'required|string|min:8|confirmed',
                ]);

                if (! Hash::check($request->current_password, $user->password)) {
                    return response()->json(['error' => 'Current password is incorrect.'], 422);
                }
            } else {
                $request->validate([
                    'password' => 'required|string|min:8|confirmed',
                ]);
            }
        } catch (ValidationException $e) {
            $first = collect($e->errors())->flatten()->first();

            return response()->json(['error' => $first ?? 'Validation failed.'], 422);
        }

        $user->update([
            'password' => Hash::make($request->password),
            'password_set_at' => now(),
        ]);

        return response()->json(['ok' => true]);
    }

    public function providers(Request $request): JsonResponse
    {
        $providers = $request->user()->providers()->get(['provider', 'created_at']);

        return response()->json($providers->map(fn ($p) => [
            'provider' => $p->provider,
            'linked_at' => $p->created_at->toISOString(),
        ]));
    }

    public function verifyEmail(Request $request, string $id, string $hash): JsonResponse|RedirectResponse
    {
        $user = User::find($id);

        if (! $user || ! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            if ($request->expectsJson()) {
                return response()->json(['error' => 'Invalid verification link.'], 403);
            }

            return redirect(config('daemon8.site_url').'/dashboard?verify=invalid');
        }

        if ($user->hasVerifiedEmail()) {
            if ($request->expectsJson()) {
                return response()->json(['already_verified' => true]);
            }

            return redirect(config('daemon8.site_url').'/dashboard');
        }

        $user->markEmailAsVerified();
        event(new Verified($user));

        if ($user->licenses()->doesntExist()) {
            app(LicenseService::class)->createFreeLicense($user);
        }

        if ($request->expectsJson()) {
            return response()->json(['verified' => true]);
        }

        return redirect(config('daemon8.site_url').'/dashboard?verify=success');
    }

    public function register(Request $request): JsonResponse
    {
        try {
            $request->validate([
                'email' => 'required|email',
            ]);
        } catch (ValidationException $e) {
            $first = collect($e->errors())->flatten()->first();

            return response()->json(['error' => $first ?? 'Invalid input.'], 422);
        }

        $email = $request->input('email');

        $existing = User::where('email', $email)->first();

        if ($existing) {
            if ($existing->hasVerifiedEmail()) {
                return response()->json(['status' => 'exists']);
            }

            // Unverified: resend the verification email and tell the frontend
            // to show the "check your inbox" screen.
            $existing->sendEmailVerificationNotification();

            return response()->json(['status' => 'pending']);
        }

        // New user: create inside a SAVEPOINT so a unique-email race doesn't
        // poison the outer request context.
        try {
            $user = DB::transaction(function () use ($email) {
                return User::create([
                    'email' => $email,
                    'name' => '',
                    'password' => null,
                    'password_set_at' => null,
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            // A concurrent request won the race. Treat as pending.
            $user = User::where('email', $email)->firstOrFail();

            if ($user->hasVerifiedEmail()) {
                return response()->json(['status' => 'exists']);
            }

            $user->sendEmailVerificationNotification();

            return response()->json(['status' => 'pending']);
        }

        if ($user->licenses()->doesntExist()) {
            app(LicenseService::class)->createFreeLicense($user);
        }

        $user->sendEmailVerificationNotification();

        return response()->json(['status' => 'created'], 201);
    }

    public function resendVerification(Request $request): JsonResponse
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['error' => 'Email already verified.'], 422);
        }

        $request->user()->sendEmailVerificationNotification();

        return response()->json(['sent' => true]);
    }
}
