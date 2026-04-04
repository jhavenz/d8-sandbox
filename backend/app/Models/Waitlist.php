<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Waitlist extends Model
{
    use HasUlids;

    protected $table = 'waitlist';

    protected $fillable = [
        'email',
        'platform',
        'confirmed',
        'token',
        'confirmed_at',
    ];

    protected function casts(): array
    {
        return [
            'confirmed' => 'boolean',
            'confirmed_at' => 'datetime',
        ];
    }
}
