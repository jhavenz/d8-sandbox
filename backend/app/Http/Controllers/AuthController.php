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
        LicenseService $licenseService,
    ): RedirectResponse {
        $socialUser = Socialite::driver($provider)->stateless()->user();

        if (! $socialUser->getEmail()) {
            return redirect(config('daemon8.site_url').'/login?error=email_required');
        }

        // All three branches run inside a DB transaction so partial-failure
        // states (user without provider, user without trial license, etc.)
        // never persist. `$wasCreated` is flagged out of the transaction so
        // we can dispatch the Registered event and call Auth::login AFTER
        // the commit -- we never want the event listener's I/O (welcome
        // email, analytics) running while we hold row locks.
        $wasCreated = false;

        $user = DB::transaction(function () use ($provider, $socialUser, $licenseService, &$wasCreated) {
            // 1. Provider already linked -- just refresh profile fields.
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
                }

                return $user;
            }

            // 2. User exists by email -- link the new provider.
            $user = User::where('email', $socialUser->getEmail())
                ->lockForUpdate()
                ->first();

            if ($user) {
                // createOrFirst catches UniqueConstraintViolationException
                // internally, so a racing parallel request for the same
                // (provider, provider_id) pair doesn't 500 the loser.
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
                }

                return $user;
            }

            // 3. Brand new user -- create user, provider, and trial license
            //    atomically. If ANY write fails, all three roll back.
            //
            // The inner DB::transaction opens a SAVEPOINT on Postgres so a
            // unique-email race can be caught without poisoning the outer
            // transaction. Without the savepoint, Postgres marks the whole
            // transaction as "aborted" on the unique violation and every
            // subsequent query fails with "current transaction is aborted".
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
                // Savepoint rolled back; outer transaction is still valid.
                // Recover onto the winning row under a lock so we don't
                // re-race the parallel callback.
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

            if ($wasCreated) {
                $licenseService->createTrialLicense($user);
            }

            return $user;
        });

        // Post-commit side effects: event dispatch for new users, then
        // authenticate. Session::regenerate() is the load-bearing defense
        // against OAuth session fixation -- every successful login path
        // must call it.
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

        if ($request->expectsJson()) {
            return response()->json(['verified' => true]);
        }

        return redirect(config('daemon8.site_url').'/dashboard?verify=success');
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
