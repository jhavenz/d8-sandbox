<?php

namespace App\Models;

use App\Notifications\VerifyEmail;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasUlids, Notifiable;

    protected $fillable = [
        'email',
        'name',
        'avatar_url',
        'password',
        'password_set_at',
        'email_verified_at',
    ];

    protected $hidden = [
        'password',
    ];

    protected function casts(): array
    {
        return [
            'password_set_at' => 'datetime',
            'email_verified_at' => 'datetime',
        ];
    }

    public function licenses(): HasMany
    {
        return $this->hasMany(License::class);
    }

    public function providers(): HasMany
    {
        return $this->hasMany(UserProvider::class);
    }

    public function hasPassword(): bool
    {
        return $this->password_set_at !== null;
    }

    /**
     * Send the email verification notification via the queue.
     * Overrides MustVerifyEmail's default (sync) notify call so that
     * OAuth signup / resend flows don't block on Resend's HTTP latency.
     */
    public function sendEmailVerificationNotification(): void
    {
        $this->notify(new VerifyEmail);
    }
}
