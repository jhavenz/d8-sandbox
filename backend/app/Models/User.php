<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

class User extends Authenticatable
{
    use HasUlids;

    protected $fillable = [
        'email',
        'name',
        'avatar_url',
        'provider',
        'provider_id',
    ];

    protected $hidden = [
        'provider',
        'provider_id',
    ];

    public function licenses(): HasMany
    {
        return $this->hasMany(License::class);
    }
}
