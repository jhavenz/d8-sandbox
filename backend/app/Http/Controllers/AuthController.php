<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\UserProvider;
use App\Services\LicenseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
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
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if ($user && !$user->hasPassword()) {
            return response()->json(['error' => 'No password set. Sign in with Google or GitHub, then set a password from the dashboard.'], 422);
        }

        if (!Auth::attempt($request->only('email', 'password'))) {
            return response()->json(['error' => 'Invalid email or password.'], 401);
        }

        $request->session()->regenerate();

        return response()->json([
            'id' => $user->id,
            'email' => $user->email,
            'name' => $user->name,
            'avatar_url' => $user->avatar_url,
            'has_password' => $user->hasPassword(),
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

    public function callback(string $provider, LicenseService $licenseService): RedirectResponse
    {
        $socialUser = Socialite::driver($provider)->stateless()->user();

        // 1. Check if this provider account is already linked
        $existing = UserProvider::where('provider', $provider)
            ->where('provider_id', $socialUser->getId())
            ->first();

        if ($existing) {
            $user = $existing->user;
            $user->update([
                'name' => $socialUser->getName(),
                'avatar_url' => $socialUser->getAvatar(),
            ]);
            Auth::login($user);

            return redirect(config('daemon8.site_url') . '/dashboard');
        }

        // 2. Check if a user with this email already exists
        $user = User::where('email', $socialUser->getEmail())->first();

        if ($user) {
            UserProvider::create([
                'user_id' => $user->id,
                'provider' => $provider,
                'provider_id' => $socialUser->getId(),
            ]);

            $user->update([
                'name' => $user->name ?? $socialUser->getName(),
                'avatar_url' => $user->avatar_url ?? $socialUser->getAvatar(),
            ]);

            Auth::login($user);

            return redirect(config('daemon8.site_url') . '/dashboard');
        }

        // 3. New user
        $user = User::create([
            'email' => $socialUser->getEmail(),
            'name' => $socialUser->getName(),
            'avatar_url' => $socialUser->getAvatar(),
        ]);

        UserProvider::create([
            'user_id' => $user->id,
            'provider' => $provider,
            'provider_id' => $socialUser->getId(),
        ]);

        $licenseService->createTrialLicense($user);

        Auth::login($user);

        return redirect(config('daemon8.site_url') . '/dashboard');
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
        } catch (\Illuminate\Validation\ValidationException $e) {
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
}
