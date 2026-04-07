<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VerifyEmailLinkTest extends TestCase
{
    use RefreshDatabase;

    // The email link must contain `verify_path` (a relative path) and NOT
    // `verify_url` (the old full-URL form that was SSRF-vulnerable).
    public function test_email_link_contains_verify_path_not_verify_url(): void
    {
        $user = User::create([
            'email' => 'verify-link@example.com',
            'name' => 'Test',
            'password' => bcrypt('password'),
        ]);

        // Trigger Laravel's VerifyEmail notification URL-builder callback
        // exactly the way the framework does -- via the notification class.
        $notification = new VerifyEmail;
        $reflection = new \ReflectionClass($notification);
        $method = $reflection->getMethod('verificationUrl');
        $method->setAccessible(true);
        $url = $method->invoke($notification, $user);

        $this->assertStringContainsString('verify_path=', $url);
        $this->assertStringNotContainsString('verify_url=', $url);
    }

    // The generated verify_path must be a relative path (leading slash),
    // not a full URL. This is the load-bearing SSRF defense.
    public function test_verify_path_is_relative_not_absolute(): void
    {
        $user = User::create([
            'email' => 'verify-rel@example.com',
            'name' => 'Test',
            'password' => bcrypt('password'),
        ]);

        $notification = new VerifyEmail;
        $reflection = new \ReflectionClass($notification);
        $method = $reflection->getMethod('verificationUrl');
        $method->setAccessible(true);
        $url = $method->invoke($notification, $user);

        $query = parse_url($url, PHP_URL_QUERY);
        parse_str((string) $query, $params);

        $verifyPath = $params['verify_path'] ?? null;
        $this->assertNotNull($verifyPath);
        $this->assertIsString($verifyPath);
        $this->assertStringStartsWith('/api/auth/verify-email/', $verifyPath);
        $this->assertStringNotContainsString('http://', $verifyPath);
        $this->assertStringNotContainsString('https://', $verifyPath);
        $this->assertStringContainsString('signature=', $verifyPath);
        $this->assertStringContainsString('expires=', $verifyPath);
    }

    // The reconstructed signed URL (what the frontend will actually fetch)
    // must still pass Laravel's signed middleware.
    public function test_reconstructed_url_passes_signature_validation(): void
    {
        $user = User::create([
            'email' => 'verify-sig@example.com',
            'name' => 'Test',
            'password' => bcrypt('password'),
        ]);

        $notification = new VerifyEmail;
        $reflection = new \ReflectionClass($notification);
        $method = $reflection->getMethod('verificationUrl');
        $method->setAccessible(true);
        $url = $method->invoke($notification, $user);

        $query = parse_url($url, PHP_URL_QUERY);
        parse_str((string) $query, $params);
        $verifyPath = $params['verify_path'];

        // Simulate what the SSR server function does: fetch the path with
        // Accept: application/json so the backend returns JSON instead of
        // the dashboard redirect. The frontend uses the same header.
        $response = $this->actingAs($user)->getJson($verifyPath);

        $response->assertOk();
        $response->assertJson(['verified' => true]);

        $user->refresh();
        $this->assertTrue($user->hasVerifiedEmail());
    }
}
